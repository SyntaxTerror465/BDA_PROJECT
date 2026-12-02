
// =============================================================================
// MongoDB — Member Reading Profiles (Component B)
// File: MongoDB/02_queries.js
//
// Run 01_seed.js first.
//
// Execute from the project root:
//
// docker compose exec -T mongo mongosh -u student -p student \
//     --authenticationDatabase admin < MongoDB/02_queries.js
//
// Dataset:
//   1,000 member profiles
//   12,000 reading-history events
//   6,000 reviews
//
// This file contains queries and performance evaluation only.
// It does NOT generate data or drop collections.
// =============================================================================

const lib = db.getSiblingDB('library');

const profiles = lib.member_profiles;
const history = lib.reading_history;
const reviews = lib.reviews;


// =============================================================================
// HELPER FUNCTION
// =============================================================================

// Displays query results in a readable format.

const show = (label, cursor) => {

    print('\n=== ' + label + ' ===');

    const docs = cursor.toArray();

    docs.forEach((doc) => printjson(doc));

    print(
        '(' + docs.length +
        ' result' + (docs.length === 1 ? '' : 's') + ')'
    );
};


// =============================================================================
// Q1. FIND ONE MEMBER PROFILE
// =============================================================================

// Goal:
// Retrieve the complete profile of member M-1001.
//
// MongoDB advantage:
// Preferences, interests, recommendations, statistics and recent reads
// are stored together in one nested document.
//
// The unique index on memberNumber supports this query.

show(
    'Q1 - Complete profile of member M-1001',

    profiles.find({
        memberNumber: 'M-1001'
    })
);


// =============================================================================
// Q2. QUERY NESTED ARRAYS USING $elemMatch
// =============================================================================

// Goal:
// Find members with a strong interest in Science fiction.
// The interest weight must be at least 0.3.
//
// $elemMatch ensures topic and weight belong to the SAME array element.
//
// The compound multikey index supports this search.

show(
    'Q2 - Members strongly interested in Science fiction',

    profiles.find(
        {
            interests: {
                $elemMatch: {
                    topic: 'Science fiction',
                    weight: { $gte: 0.3 }
                }
            }
        },
        {
            _id: 0,
            memberNumber: 1,
            fullName: 1,
            interests: 1
        }
    ).limit(5)
);


// =============================================================================
// Q3. QUERY OPTIONAL NESTED FIELDS
// =============================================================================

// Goal:
// Find members who:
// - Want SMS notifications.
// - Prefer the audiobook format.
//
// Some profiles do not have notifications, formats or accessibility fields.
// MongoDB allows these fields to be optional.

const q3 = {
    'preferences.notifications.channel': 'sms',
    'preferences.formats': 'audiobook'
};

print('\n=== Q3 - Flexible member preferences ===');

printjson({

    membersWantingSmsAndAudiobooks:
        profiles.countDocuments(q3),

    membersWithAccessibilitySettings:
        profiles.countDocuments({
            'preferences.accessibility': { $exists: true }
        })
});

show(
    'Q3 - First members wanting SMS and audiobooks',

    profiles.find(
        q3,
        {
            _id: 0,
            memberNumber: 1,
            fullName: 1,
            'preferences.notifications': 1,
            'preferences.formats': 1
        }
    ).limit(5)
);


// =============================================================================
// Q4. AGGREGATION: REVIEW STATISTICS PER GENRE
// =============================================================================

// Goal:
// Calculate for each genre:
// - Number of reviews.
// - Average rating.
// - Average helpful votes.
//
// Pipeline:
// $unwind -> $group -> $match -> $project -> $sort
//
// At least 100 reviews are required for a genre to appear.
// This threshold is suitable for the larger dataset.

show(
    'Q4 - Aggregation: review statistics per genre',

    reviews.aggregate([

        // Each genre becomes a separate document.
        {
            $unwind: '$genres'
        },

        // Calculate statistics for each genre.
        {
            $group: {
                _id: '$genres',

                reviewCount: {
                    $sum: 1
                },

                averageRating: {
                    $avg: '$rating'
                },

                averageHelpfulVotes: {
                    $avg: '$helpfulVotes'
                }
            }
        },

        // Keep genres with at least 100 reviews.
        {
            $match: {
                reviewCount: { $gte: 100 }
            }
        },

        // Format the results.
        {
            $project: {
                _id: 0,
                genre: '$_id',
                reviewCount: 1,

                averageRating: {
                    $round: ['$averageRating', 2]
                },

                averageHelpfulVotes: {
                    $round: ['$averageHelpfulVotes', 1]
                }
            }
        },

        // Highest-rated genres first.
        {
            $sort: {
                averageRating: -1
            }
        }

    ])
);


// =============================================================================
// Q5. AGGREGATION + $LOOKUP: TOP READERS IN 2025
// =============================================================================

// Goal:
// Find the five members who finished the most books during 2025.
//
// $match filters finished books in 2025.
// $group counts finished books per member.
// $sort ranks the members.
// $limit keeps the top five.
// $lookup retrieves their names from member_profiles.

show(
    'Q5 - Aggregation: top five readers of 2025',

    history.aggregate([

        {
            $match: {
                status: 'finished',

                borrowedAt: {
                    $gte: new Date('2025-01-01T00:00:00Z'),
                    $lt: new Date('2026-01-01T00:00:00Z')
                }
            }
        },

        {
            $group: {
                _id: '$memberNumber',

                finishedBooks: {
                    $sum: 1
                }
            }
        },

        {
            $sort: {
                finishedBooks: -1,
                _id: 1
            }
        },

        {
            $limit: 5
        },

        {
            $lookup: {
                from: 'member_profiles',
                localField: '_id',
                foreignField: 'memberNumber',
                as: 'profile'
            }
        },

        {
            $project: {
                _id: 0,
                memberNumber: '$_id',
                finishedBooks: 1,

                memberName: {
                    $arrayElemAt: ['$profile.fullName', 0]
                }
            }
        }

    ])
);


// =============================================================================
// Q6. AGGREGATION: BEST-RATED BOOKS
// =============================================================================

// Goal:
// Calculate the average rating of each book and display the top five.
//
// Only books with at least five reviews are included.
//
// This prevents a book with only one review from ranking above
// books with a more representative number of ratings.

show(
    'Q6 - Aggregation: top five books by average rating',

    reviews.aggregate([

        {
            $group: {
                _id: {
                    titleId: '$titleId',
                    title: '$title'
                },

                reviewCount: {
                    $sum: 1
                },

                averageRating: {
                    $avg: '$rating'
                }
            }
        },

        {
            $match: {
                reviewCount: { $gte: 5 }
            }
        },

        {
            $sort: {
                averageRating: -1,
                reviewCount: -1,
                '_id.titleId': 1
            }
        },

        {
            $limit: 5
        },

        {
            $project: {
                _id: 0,
                titleId: '$_id.titleId',
                title: '$_id.title',
                reviewCount: 1,

                averageRating: {
                    $round: ['$averageRating', 2]
                }
            }
        }

    ])
);


// =============================================================================
// Q7. AGGREGATION + $LOOKUP: COLLABORATIVE RECOMMENDATIONS
// =============================================================================

// Goal:
// Find books borrowed by members who also borrowed title 1.
//
// Example:
// If members who borrowed A Wizard of Earthsea also borrowed other books,
// those other books can be recommended to readers of title 1.
//
// The query counts DISTINCT readers per recommended title,
// not repeated borrowing events.

show(
    'Q7 - Aggregation: books borrowed by readers of title 1',

    history.aggregate([

        // Step 1: Find members who borrowed title 1.
        {
            $match: {
                titleId: 1
            }
        },

        // Step 2: Keep one entry per member.
        {
            $group: {
                _id: '$memberNumber'
            }
        },

        // Step 3: Find all reading-history documents of those members.
        {
            $lookup: {
                from: 'reading_history',
                localField: '_id',
                foreignField: 'memberNumber',
                as: 'otherReads'
            }
        },

        {
            $unwind: '$otherReads'
        },

        // Step 4: Exclude title 1 itself.
        {
            $match: {
                'otherReads.titleId': { $ne: 1 }
            }
        },

        // Step 5: Keep one entry per member and recommended title.
        {
            $group: {
                _id: {
                    memberNumber: '$_id',
                    titleId: '$otherReads.titleId',
                    title: '$otherReads.title'
                }
            }
        },

        // Step 6: Count distinct readers for each title.
        {
            $group: {
                _id: {
                    titleId: '$_id.titleId',
                    title: '$_id.title'
                },

                readers: {
                    $sum: 1
                }
            }
        },

        {
            $sort: {
                readers: -1,
                '_id.titleId': 1
            }
        },

        {
            $limit: 5
        },

        {
            $project: {
                _id: 0,
                titleId: '$_id.titleId',
                title: '$_id.title',
                readers: 1
            }
        }

    ])
);


// =============================================================================
// Q8. FULL-TEXT SEARCH IN REVIEWS
// =============================================================================

// Goal:
// Search reviews containing the words "beautiful" or "prose".
//
// Requires the text index created in 01_seed.js.
//
// MongoDB text search allows searching review content without
// manually checking every review document.

show(
    'Q8 - Text search: beautiful prose',

    reviews.find(
        {
            $text: {
                $search: 'beautiful prose'
            }
        },
        {
            _id: 0,
            title: 1,
            text: 1,
            rating: 1,

            score: {
                $meta: 'textScore'
            }
        }
    )
    .sort({
        score: {
            $meta: 'textScore'
        }
    })
    .limit(5)
);


// =============================================================================
// Q9. ATOMIC UPDATE OF A NESTED ARRAY
// =============================================================================

// Goal:
// Add a new read at the beginning of M-1002's recentReads array.
//
// $push + $each + $position + $slice:
//
// - Inserts the new read at position 0.
// - Keeps only the first 10 entries.
// - Executes the update atomically.
//
// The original array is restored after the demonstration.

print('\n=== Q9 - Atomic bounded update of recentReads ===');

const targetMember = profiles.findOne(
    { memberNumber: 'M-1002' },
    { recentReads: 1 }
);

if (targetMember === null) {

    print('Q9 skipped: member M-1002 does not exist.');

} else {

    const originalRecentReads = targetMember.recentReads;

    // This is a temporary demonstration event.
    const temporaryRead = {
        titleId: 2,
        title: 'Things Fall Apart',
        borrowedAt: new Date(),
        status: 'reading',
        demonstration: true
    };

    const updateResult = profiles.updateOne(

        {
            memberNumber: 'M-1002'
        },

        {
            $push: {
                recentReads: {
                    $each: [temporaryRead],
                    $position: 0,
                    $slice: 10
                }
            }
        }

    );

    const updatedProfile = profiles.findOne(
        { memberNumber: 'M-1002' },
        { recentReads: 1 }
    );

    printjson({

        matched: updateResult.matchedCount,

        modified: updateResult.modifiedCount,

        recentReadsLengthAfterPush:
            updatedProfile.recentReads.length,

        firstRecentRead:
            updatedProfile.recentReads[0]
    });

    // Restore the original array.
    if (originalRecentReads === undefined) {

        profiles.updateOne(
            { memberNumber: 'M-1002' },
            {
                $unset: {
                    recentReads: ''
                }
            }
        );

    } else {

        profiles.updateOne(
            { memberNumber: 'M-1002' },
            {
                $set: {
                    recentReads: originalRecentReads
                }
            }
        );
    }

    print('Original recentReads array restored.');
}


// =============================================================================
// Q10. PERFORMANCE EVALUATION USING explain()
// =============================================================================

// Goal:
// Examine how indexes affect query execution.
//
// executionStats provides:
//
// - nReturned: number of documents returned.
// - totalKeysExamined: number of index keys examined.
// - totalDocsExamined: number of documents examined.
// - executionTimeMillis: execution time reported by MongoDB.
//
// These measurements depend on the machine and database state.

function showPerformance(label, explanation) {

    print('\n=== ' + label + ' ===');

    const stats = explanation.executionStats;

    printjson({

        nReturned: stats.nReturned,

        totalKeysExamined: stats.totalKeysExamined,

        totalDocsExamined: stats.totalDocsExamined,

        executionTimeMillis: stats.executionTimeMillis

    });

    print('Winning execution plan:');

    printjson(explanation.queryPlanner.winningPlan);
}


// -----------------------------------------------------------------------------
// Performance test 1: Member profile lookup
// Expected index: member_number_unique
// -----------------------------------------------------------------------------

const performance1 = profiles
    .find({
        memberNumber: 'M-1001'
    })
    .explain('executionStats');

showPerformance(
    'Performance test 1 - Member profile lookup',
    performance1
);


// -----------------------------------------------------------------------------
// Performance test 2: Nested interest search
// Expected index: interest_topic_weight
// -----------------------------------------------------------------------------

const performance2 = profiles
    .find({
        interests: {
            $elemMatch: {
                topic: 'Science fiction',
                weight: { $gte: 0.3 }
            }
        }
    })
    .explain('executionStats');

showPerformance(
    'Performance test 2 - Nested interest search',
    performance2
);


// -----------------------------------------------------------------------------
// Performance test 3: Member reading history
// Expected index: member_history_date
// -----------------------------------------------------------------------------

const performance3 = history
    .find({
        memberNumber: 'M-1001'
    })
    .sort({
        borrowedAt: -1
    })
    .explain('executionStats');

showPerformance(
    'Performance test 3 - Member reading history',
    performance3
);


// -----------------------------------------------------------------------------
// Performance test 4: Reviews by title
// Expected index: review_title_rating
// -----------------------------------------------------------------------------

const performance4 = reviews
    .find({
        titleId: 1
    })
    .sort({
        rating: -1
    })
    .explain('executionStats');

showPerformance(
    'Performance test 4 - Reviews by title',
    performance4
);


// =============================================================================
// FINAL COLLECTION COUNTS
// =============================================================================

print('\n========================================');
print(' COMPONENT B - FINAL COLLECTION COUNTS');
print('========================================');

const profileCount = profiles.countDocuments();
const historyCount = history.countDocuments();
const reviewCount = reviews.countDocuments();

printjson({

    member_profiles: profileCount,

    reading_history: historyCount,

    reviews: reviewCount,

    totalDocuments:
        profileCount + historyCount + reviewCount
});

print('\nAll Component B queries and performance tests completed.');


// =============================================================================
// END OF FILE
// =============================================================================
