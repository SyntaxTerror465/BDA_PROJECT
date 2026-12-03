
const lib = db.getSiblingDB("library");

// Q1.Retrieve one member's profile, including nested preferences, interests, recommendations, recent reads and reading statistics.
const q1 = lib.member_profiles.findOne(
    {
        memberNumber: "M-1002"
    },
    {
        _id: 0,
        memberNumber: 1,
        fullName: 1,
        preferences: 1,
        interests: 1,
        recommendations: 1,
        recentReads: 1,
        stats: 1
    }
);

printjson(q1);



// Q2. ANALYZE MEMBERS' INTEREST IN SCIENCE FICTION

print("\n========== Q2. SCIENCE FICTION INTEREST ANALYSIS ==========");

const q2 = lib.member_profiles.aggregate([
    {
        $unwind: "$interests"    //$unwind separates the array elements into individual documents.
    },
    {
        $match: {
            "interests.topic": "Science fiction",
            "interests.weight": { $gte:  0.7 }
        }
    },
    {
        $sort: {
            "interests.weight": -1
        }
    },
    {
        $group: {
            _id: "$memberNumber",
            fullName: { $first: "$fullName" },
            interestWeight: { $first: "$interests.weight" }
        }
    },
    {
        $sort: {
            interestWeight: -1
        }
    },
    {
        $limit: 10
    },
    {
        $project: {
            _id: 0,
            memberNumber: "$_id",
            fullName: 1,
            interestWeight: { $round: ["$interestWeight", 2] }
        }
    }
]);

q2.forEach((member) => printjson(member));



// Q3. COMPARE REVIEW PERFORMANCE ACROSS BOOK GENRES


print("\n========== Q3. GENRE REVIEW ANALYSIS ==========");

const q3 = lib.reviews.aggregate([
    {
        $unwind: "$genres"
    },
    {
        $group: {
            _id: "$genres",

            reviewCount: {
                $sum: 1
            },

            averageRating: {
                $avg: "$rating"
            },

            highestRating: {
                $max: "$rating"
            },

            lowestRating: {
                $min: "$rating"
            },

            positiveReviews: {
                $sum: {
                    $cond: [
                        { $gte: ["$rating", 4] },
                        1,
                        0
                    ]
                }
            },

            totalHelpfulVotes: {
                $sum: "$helpfulVotes"
            }
        }
    },
    {
        $sort: {
            averageRating: -1,
            reviewCount: -1
        }
    },
    {
        $limit: 10
    },
    {
        $project: {
            _id: 0,
            genre: "$_id",
            reviewCount: 1,
            averageRating: {
                $round: ["$averageRating", 2]
            },
            highestRating: 1,
            lowestRating: 1,
            positiveReviews: 1,
            positiveReviewPercentage: {
                $round: [
                    {
                        $multiply: [
                            {
                                $divide: [
                                    "$positiveReviews",
                                    "$reviewCount"
                                ]
                            },
                            100
                        ]
                    },
                    2
                ]
            },
            totalHelpfulVotes: 1
        }
    }
]);

q3.forEach((genre) => printjson(genre));



// Q4. IDENTIFY THE MOST ACTIVE READERS DURING 2025

print("\n========== Q4. TOP READERS OF 2025 ==========");

const q4 = lib.reading_history.aggregate([
    {
        $match: {
            borrowedAt: {
                $gte: new Date("2025-01-01"),
                $lt: new Date("2026-01-01")
            }
        }
    },
    {
        $group: {
            _id: "$memberNumber",

            totalEvents: {
                $sum: 1
            },

            finishedBooks: {
                $sum: {
                    $cond: [
                        { $eq: ["$status", "finished"] },
                        1,
                        0
                    ]
                }
            },

            abandonedBooks: {
                $sum: {
                    $cond: [
                        { $eq: ["$status", "abandoned"] },
                        1,
                        0
                    ]
                }
            }
        }
    },
    {
        $sort: {
            finishedBooks: -1,
            totalEvents: -1
        }
    },
    {
        $limit: 5
    },
    {
        $lookup: {
            from: "member_profiles",
            localField: "_id",
            foreignField: "memberNumber",
            as: "memberProfile"
        }
    },
    {
        $unwind: "$memberProfile"
    },
    {
        $project: {
            _id: 0,

            memberNumber: "$_id",
            fullName: "$memberProfile.fullName",

            totalEvents: 1,
            finishedBooks: 1,
            abandonedBooks: 1,

            completionPercentage: {
                $round: [
                    {
                        $multiply: [
                            {
                                $divide: [
                                    "$finishedBooks",
                                    "$totalEvents"
                                ]
                            },
                            100
                        ]
                    },
                    2
                ]
            }
        }
    }
]);

q4.forEach((member) => printjson(member));



// Q5. SEARCH AND RANK REVIEWS BY TEXT RELEVANCE
// ============================================================

// Uses the text index created in 01_seed.js.
// $text       -> searches for the exact phrase "beautiful prose"
// $meta       -> retrieves the relevance score
// $sort       -> ranks the most relevant reviews first
// $limit      -> returns the first 10 results

print("\n========== Q5. FULL-TEXT REVIEW SEARCH ==========");

const q5 = lib.reviews.find(
    {
        $text: {
            $search: "\"beautiful prose\""
        }
    },
    {
        _id: 0,
        title: 1,
        memberNumber: 1,
        rating: 1,
        text: 1,
        score: {
            $meta: "textScore"
        }
    }
).sort({
    score: {
        $meta: "textScore"
    }
}).limit(10);

q5.forEach((review) => printjson(review));


print("\n========== ALL FIVE QUERIES COMPLETED ==========");
