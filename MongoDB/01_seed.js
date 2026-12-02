
// =============================================================================
// MongoDB — Member Reading Profiles (Component B)
// File: MongoDB/01_seed.js
//
// Purpose:
//   Store flexible, member-centred reading data in MongoDB.
//
// Collections:
//   1. member_profiles  -> preferences, interests, recommendations, recent reads
//   2. reading_history  -> one document per reading/borrowing event
//   3. reviews          -> book reviews, ratings and tags
//
// Run from the project root:
//
// docker compose exec -T mongo mongosh -u student -p student \
//     --authenticationDatabase admin < MongoDB/01_seed.js
//
// Dataset:
//   1,000 member profiles
//   12,000 reading-history events
//   6,000 reviews
//   TOTAL: 19,000 documents
//
// The first three profiles and first three titles are manually defined.
// The remaining data is generated deterministically.
//
// Re-running this script rebuilds ONLY the three collections below.
// =============================================================================

const lib = db.getSiblingDB('library');

print('\n========================================');
print(' COMPONENT B - MongoDB initialization');
print('========================================');


// =============================================================================
// 1. CONFIGURATION AND DETERMINISTIC RANDOM GENERATOR
// =============================================================================

const N_MEMBERS = 1000;
const N_TITLES = 300;
const N_HISTORY = 12000;
const N_REVIEWS = 6000;

const RANDOM_SEED = 20260202;
let randomSeed = RANDOM_SEED;

// Deterministic pseudo-random generator.
// The same seed produces the same generated dataset.
function random() {
    randomSeed = (1664525 * randomSeed + 1013904223) >>> 0;
    return randomSeed / 4294967296;
}

function randomInt(min, max) {
    return Math.floor(random() * (max - min + 1)) + min;
}

function pick(array) {
    return array[randomInt(0, array.length - 1)];
}

function randomDate(start, end) {
    return new Date(
        start.getTime() +
        Math.floor(random() * (end.getTime() - start.getTime()))
    );
}

const branches = ['CENTRAL', 'EAST', 'WEST'];

const allGenres = [
    'Fantasy',
    'Science fiction',
    'Mystery',
    'History',
    'Gothic',
    'Literary fiction',
    'Adventure',
    'Romance'
];

const allFormats = ['print', 'ebook', 'audiobook'];
const allLanguages = ['en', 'fr', 'ar'];

const reviewTexts = [
    'Beautiful prose and an unforgettable story.',
    'A fascinating book with memorable characters.',
    'A brilliant story with thought-provoking ideas.',
    'The writing is excellent and the plot is engaging.',
    'A classic book that deserves to be read again.',
    'An interesting story with a powerful message.',
    'Beautiful prose makes this book a pleasure to read.',
    'A wonderful book with an unexpected ending.',
    'The characters are realistic and well developed.',
    'A good book, although some chapters are slow.'
];


// =============================================================================
// 2. REBUILD THE THREE COLLECTIONS
// =============================================================================

// Warning:
// This removes existing data in these three collections.
// It does not affect PostgreSQL or other MongoDB collections.

['member_profiles', 'reading_history', 'reviews'].forEach((name) => {
    lib.getCollection(name).drop();
});


// =============================================================================
// 3. CREATE COLLECTIONS WITH VALIDATION RULES
// =============================================================================

// MEMBER PROFILES

lib.createCollection('member_profiles', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: [
                '_id',
                'memberNumber',
                'fullName',
                'preferences',
                'interests'
            ],
            properties: {
                _id: {
                    bsonType: 'number'
                },
                memberNumber: {
                    bsonType: 'string',
                    pattern: '^M-[0-9]+$'
                },
                fullName: {
                    bsonType: 'string'
                },
                preferences: {
                    bsonType: 'object',
                    required: ['genres'],
                    properties: {
                        genres: {
                            bsonType: 'array',
                            maxItems: 8
                        },
                        formats: {
                            bsonType: 'array'
                        },
                        languages: {
                            bsonType: 'array'
                        },
                        notifications: {
                            bsonType: 'object'
                        },
                        readingGoal: {
                            bsonType: 'object'
                        },
                        accessibility: {
                            bsonType: 'object'
                        }
                    }
                },
                interests: {
                    bsonType: 'array',
                    items: {
                        bsonType: 'object',
                        required: ['topic', 'weight'],
                        properties: {
                            topic: {
                                bsonType: 'string'
                            },
                            weight: {
                                bsonType: 'number',
                                minimum: 0,
                                maximum: 1
                            },
                            source: {
                                bsonType: 'string'
                            }
                        }
                    }
                },
                recommendations: {
                    bsonType: 'object'
                },
                recentReads: {
                    bsonType: 'array',
                    maxItems: 10
                },
                stats: {
                    bsonType: 'object'
                }
            }
        }
    }
});


// READING HISTORY

lib.createCollection('reading_history', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: [
                'memberId',
                'memberNumber',
                'titleId',
                'borrowedAt',
                'status'
            ],
            properties: {
                memberId: {
                    bsonType: 'number'
                },
                memberNumber: {
                    bsonType: 'string'
                },
                titleId: {
                    bsonType: 'number'
                },
                title: {
                    bsonType: 'string'
                },
                genres: {
                    bsonType: 'array'
                },
                branchCode: {
                    bsonType: 'string'
                },
                borrowedAt: {
                    bsonType: 'date'
                },
                returnedAt: {
                    bsonType: ['date', 'null']
                },
                status: {
                    enum: ['reading', 'finished', 'abandoned']
                },
                progressPct: {
                    bsonType: 'number',
                    minimum: 0,
                    maximum: 100
                },
                format: {
                    bsonType: 'string'
                }
            }
        }
    }
});


// REVIEWS

lib.createCollection('reviews', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: [
                'titleId',
                'title',
                'memberNumber',
                'rating',
                'createdAt'
            ],
            properties: {
                titleId: {
                    bsonType: 'number'
                },
                title: {
                    bsonType: 'string'
                },
                memberNumber: {
                    bsonType: 'string'
                },
                genres: {
                    bsonType: 'array'
                },
                rating: {
                    bsonType: 'number',
                    minimum: 1,
                    maximum: 5
                },
                text: {
                    bsonType: 'string'
                },
                tags: {
                    bsonType: 'array',
                    maxItems: 5
                },
                helpfulVotes: {
                    bsonType: 'number'
                },
                createdAt: {
                    bsonType: 'date'
                },
                spoiler: {
                    bsonType: 'bool'
                },
                editionFormat: {
                    bsonType: 'string'
                }
            }
        }
    }
});

print('\nThree collections created with validation rules.');


// =============================================================================
// 4. CREATE A SMALL BOOK CATALOG
// =============================================================================

// The first three titles correspond to the reference SQL titles.
// The remaining titles are generated for the MongoDB dataset.

const titles = [
    {
        titleId: 1,
        title: 'A Wizard of Earthsea',
        genres: ['Fantasy', 'Coming of age']
    },
    {
        titleId: 2,
        title: 'Things Fall Apart',
        genres: ['Literary fiction', 'History']
    },
    {
        titleId: 3,
        title: 'Frankenstein',
        genres: ['Gothic', 'Science fiction']
    }
];

for (let id = 4; id <= N_TITLES; id++) {

    let genre1 = pick(allGenres);
    let genre2 = pick(allGenres);

    while (genre2 === genre1) {
        genre2 = pick(allGenres);
    }

    let generatedTitle;

    if (id === 4) {
        generatedTitle = 'The Dragon Path';
        genre1 = 'Fantasy';
        genre2 = 'Adventure';
    } else {
        generatedTitle = 'Book ' + String(id).padStart(3, '0');
    }

    titles.push({
        titleId: id,
        title: generatedTitle,
        genres: [genre1, genre2]
    });
}

const titleById = new Map();

titles.forEach((book) => {
    titleById.set(book.titleId, book);
});

print('Prepared ' + titles.length + ' book titles.');


// =============================================================================
// 5. CREATE READING HISTORY
// =============================================================================

// Each document represents one borrowing/reading event.
// We first insert manually defined events for the three reference members.

const history = [];
const existingMemberTitlePairs = new Set();

function pairKey(memberId, titleId) {
    return memberId + ':' + titleId;
}

function addHistory(
    memberId,
    titleId,
    status,
    borrowedAt,
    branchCode
) {
    const key = pairKey(memberId, titleId);

    // Avoid duplicate borrowing pairs in this demonstration dataset.
    if (existingMemberTitlePairs.has(key)) {
        return false;
    }

    const book = titleById.get(titleId);

    if (!book) {
        throw new Error('Unknown title ID: ' + titleId);
    }

    let returnedAt = null;
    let progressPct = randomInt(5, 95);

    if (status === 'finished') {
        returnedAt = new Date(
            borrowedAt.getTime() +
            randomInt(5, 40) * 24 * 60 * 60 * 1000
        );
        progressPct = 100;
    }

    if (status === 'abandoned') {
        progressPct = randomInt(10, 80);
    }

    if (status === 'reading') {
        progressPct = randomInt(5, 95);
    }

    history.push({
        memberId: memberId,
        memberNumber: 'M-' + (1000 + memberId),
        titleId: titleId,
        title: book.title,
        genres: book.genres,
        branchCode: branchCode,
        borrowedAt: borrowedAt,
        returnedAt: returnedAt,
        status: status,
        progressPct: progressPct,
        format: pick(allFormats)
    });

    existingMemberTitlePairs.add(key);

    return true;
}


// -----------------------------------------------------------------------------
// 5.1 Manually defined events for Amina, Youssef and Leila
// -----------------------------------------------------------------------------

// Amina: one open loan and one finished book.
addHistory(
    1, 1, 'reading',
    new Date('2026-12-01'),
    'CENTRAL'
);

addHistory(
    1, 2, 'finished',
    new Date('2025-02-10'),
    'CENTRAL'
);


// Youssef: three finished books.
addHistory(
    2, 1, 'finished',
    new Date('2025-03-12'),
    'EAST'
);

addHistory(
    2, 3, 'finished',
    new Date('2025-04-10'),
    'EAST'
);

addHistory(
    2, 2, 'finished',
    new Date('2025-06-01'),
    'EAST'
);


// Leila: two finished books and one abandoned book.
addHistory(
    3, 3, 'finished',
    new Date('2025-07-01'),
    'CENTRAL'
);

addHistory(
    3, 2, 'abandoned',
    new Date('2025-08-01'),
    'CENTRAL'
);

addHistory(
    3, 1, 'finished',
    new Date('2025-09-01'),
    'CENTRAL'
);


// -----------------------------------------------------------------------------
// 5.2 Guarantee at least six readers for every title
// -----------------------------------------------------------------------------
//
// This ensures:
// - Q6 has at least six reviews per title.
// - Q7 has multiple readers of title 1.
// - Every generated title has a meaningful reading history.

for (let titleId = 1; titleId <= N_TITLES; titleId++) {

    let finishedReaders = history.filter((event) =>
        event.titleId === titleId &&
        event.status === 'finished'
    ).length;

    for (
        let memberId = 1;
        finishedReaders < 6 && memberId <= N_MEMBERS;
        memberId++
    ) {
        const inserted = addHistory(
            memberId,
            titleId,
            'finished',
            new Date('2025-01-01T00:00:00Z'),
            pick(branches)
        );

        if (inserted) {
            finishedReaders++;
        }
    }
}


// -----------------------------------------------------------------------------
// 5.3 Generate additional history until we reach 12,000 events
// -----------------------------------------------------------------------------

const historyStart = new Date('2025-01-01T00:00:00Z');
const historyEnd = new Date('2026-11-30T23:59:59Z');

while (history.length < N_HISTORY) {

    const memberId = randomInt(1, N_MEMBERS);
    const titleId = randomInt(1, N_TITLES);

    const statusRoll = random();

    let status;

    if (statusRoll < 0.70) {
        status = 'finished';
    } else if (statusRoll < 0.88) {
        status = 'abandoned';
    } else {
        status = 'reading';
    }

    let borrowedAt = randomDate(historyStart, historyEnd);

    // Reading events should be recent.
    if (status === 'reading') {
        borrowedAt = randomDate(
            new Date('2026-01-01T00:00:00Z'),
            historyEnd
        );
    }

    addHistory(
        memberId,
        titleId,
        status,
        borrowedAt,
        pick(branches)
    );
}

print('Prepared ' + history.length + ' reading-history events.');


// =============================================================================
// 6. BUILD MEMBER HISTORY LOOKUPS
// =============================================================================

// These maps help us create profiles and reviews consistently.

const historyByMember = new Map();
const historyByTitle = new Map();

history.forEach((event) => {

    if (!historyByMember.has(event.memberId)) {
        historyByMember.set(event.memberId, []);
    }

    historyByMember.get(event.memberId).push(event);

    if (!historyByTitle.has(event.titleId)) {
        historyByTitle.set(event.titleId, []);
    }

    historyByTitle.get(event.titleId).push(event);
});


// =============================================================================
// 7. CREATE MEMBER PROFILES
// =============================================================================

// Profile statistics and recentReads are derived from actual history.
// recentReads is always sorted newest first and limited to 10 documents.

const profiles = [];

const manualProfileData = {
    1: {
        fullName: 'Amina Benali',
        preferences: {
            genres: ['History', 'Science fiction'],
            formats: ['print', 'audiobook'],
            languages: ['en', 'ar'],
            notifications: {
                channel: 'sms',
                dueReminderDays: 3
            },
            readingGoal: {
                booksPerYear: 24,
                public: true
            }
        },
        interests: [
            {
                topic: 'Science fiction',
                weight: 0.6,
                source: 'declared'
            },
            {
                topic: 'History',
                weight: 0.4,
                source: 'declared'
            }
        ],
        recommendationTitleId: 3
    },

    2: {
        fullName: 'Youssef Haddad',
        preferences: {
            genres: ['Mystery'],
            formats: ['print'],
            languages: ['fr']
        },
        interests: [
            {
                topic: 'Mystery',
                weight: 0.7,
                source: 'declared'
            },
            {
                topic: 'Science fiction',
                weight: 0.35,
                source: 'declared'
            }
        ],
        recommendationTitleId: 4
    },

    3: {
        fullName: 'Leila Mansouri',
        preferences: {
            genres: ['Science fiction', 'Gothic'],
            formats: ['audiobook', 'ebook'],
            languages: ['ar', 'en'],
            notifications: {
                channel: 'sms',
                dueReminderDays: 2
            },
            accessibility: {
                largePrint: true,
                fontSize: 'large'
            }
        },
        interests: [
            {
                topic: 'Science fiction',
                weight: 0.45,
                source: 'declared'
            },
            {
                topic: 'Gothic',
                weight: 0.55,
                source: 'declared'
            }
        ],
        recommendationTitleId: 4
    }
};


// -----------------------------------------------------------------------------
// 7.1 Create the 1,000 profiles
// -----------------------------------------------------------------------------

for (let memberId = 1; memberId <= N_MEMBERS; memberId++) {

    const memberNumber = 'M-' + (1000 + memberId);

    const memberHistory = historyByMember.get(memberId) || [];

    // Newest events first.
    const sortedHistory = [...memberHistory].sort(
        (a, b) => b.borrowedAt - a.borrowedAt
    );

    const recentReads = sortedHistory.slice(0, 10).map((event) => ({
        titleId: event.titleId,
        title: event.title,
        borrowedAt: event.borrowedAt,
        status: event.status
    }));

    const booksBorrowed = memberHistory.length;

    const booksFinished = memberHistory.filter(
        (event) => event.status === 'finished'
    ).length;

    let profile;

    // First three manually defined profiles.
    if (manualProfileData[memberId]) {

        const manual = manualProfileData[memberId];

        const recommendedBook = titleById.get(
            manual.recommendationTitleId
        );

        profile = {
            _id: memberId,
            memberNumber: memberNumber,
            fullName: manual.fullName,
            preferences: manual.preferences,
            interests: manual.interests,
            recommendations: {
                generatedAt: new Date('2026-11-28'),
                items: [
                    {
                        titleId: recommendedBook.titleId,
                        title: recommendedBook.title,
                        score: 0.95,
                        reason: 'genre:' + recommendedBook.genres[0]
                    }
                ]
            },
            recentReads: recentReads,
            stats: {
                booksBorrowed: booksBorrowed,
                booksFinished: booksFinished
            }
        };

    } else {

        // Generate a flexible profile for the remaining members.
        const preferredGenres = [
            pick(allGenres),
            pick(allGenres)
        ];

        const preferredFormats = [];

        if (random() < 0.60) {
            preferredFormats.push(pick(allFormats));
        }

        if (random() < 0.30) {
            preferredFormats.push(pick(allFormats));
        }

        const preferences = {
            genres: [...new Set(preferredGenres)],
            formats: [...new Set(preferredFormats)],
            languages: [pick(allLanguages)]
        };

        // Optional notifications.
        if (random() < 0.40) {
            preferences.notifications = {
                channel: random() < 0.5 ? 'sms' : 'email',
                dueReminderDays: randomInt(1, 5)
            };
        }

        // Optional reading goal.
        if (random() < 0.30) {
            preferences.readingGoal = {
                booksPerYear: randomInt(6, 40),
                public: random() < 0.5
            };
        }

        // Optional accessibility settings.
        if (random() < 0.15) {
            preferences.accessibility = {
                largePrint: random() < 0.5,
                fontSize: pick(['normal', 'large'])
            };
        }

        const interests = preferences.genres.map((genre) => ({
            topic: genre,
            weight: Number(random().toFixed(2)),
            source: 'declared'
        }));

        // Find a recommendation from a genre the member prefers.
        const readTitleIds = new Set(
            memberHistory.map((event) => event.titleId)
        );

        let recommendedBook = titles.find((book) =>
            !readTitleIds.has(book.titleId) &&
            book.genres.some((genre) =>
                preferences.genres.includes(genre)
            )
        );

        // Fallback: any title the member has not read.
        if (!recommendedBook) {
            recommendedBook = titles.find(
                (book) => !readTitleIds.has(book.titleId)
            );
        }

        const recommendationReason = recommendedBook.genres.find(
            (genre) => preferences.genres.includes(genre)
        ) || recommendedBook.genres[0];

        profile = {
            _id: memberId,
            memberNumber: memberNumber,
            fullName: 'Member ' + memberId,
            preferences: preferences,
            interests: interests,
            recommendations: {
                generatedAt: new Date('2026-11-28'),
                items: [
                    {
                        titleId: recommendedBook.titleId,
                        title: recommendedBook.title,
                        score: Number((0.60 + random() * 0.39).toFixed(2)),
                        reason: 'genre:' + recommendationReason
                    }
                ]
            },
            recentReads: recentReads,
            stats: {
                booksBorrowed: booksBorrowed,
                booksFinished: booksFinished
            }
        };
    }

    profiles.push(profile);
}

lib.member_profiles.insertMany(profiles);

print('Inserted ' + profiles.length + ' member profiles.');


// =============================================================================
// 8. CREATE REVIEWS
// =============================================================================

// Important consistency rule:
// Every review must be written by a member who has a matching
// reading-history event for the reviewed title.
//
// We first create six reviews per title.
// Then we add additional reviews until we reach 6,000.

const reviews = [];
const reviewedMemberTitlePairs = new Set();

function createReview(event) {

    const key = pairKey(event.memberId, event.titleId);

    if (reviewedMemberTitlePairs.has(key)) {
        return false;
    }

    // A review must be written after the borrowing date.
    const createdAt = new Date(
        event.borrowedAt.getTime() +
        randomInt(1, 60) * 24 * 60 * 60 * 1000
    );

    const review = {
        titleId: event.titleId,
        title: event.title,
        genres: event.genres,
        memberNumber: event.memberNumber,
        rating: randomInt(3, 5),
        text: pick(reviewTexts),
        tags: pick([
            ['classic'],
            ['thought-provoking'],
            ['beautiful-prose'],
            ['engaging'],
            ['recommended']
        ]),
        helpfulVotes: randomInt(0, 30),
        createdAt: createdAt
    };

    // Optional review fields.
    if (random() < 0.30) {
        review.spoiler = random() < 0.5;
    }

    if (random() < 0.40) {
        review.editionFormat = pick(allFormats);
    }

    reviews.push(review);
    reviewedMemberTitlePairs.add(key);

    return true;
}


// -----------------------------------------------------------------------------
// 8.1 Guarantee at least six reviews for each title
// -----------------------------------------------------------------------------

for (let titleId = 1; titleId <= N_TITLES; titleId++) {

    const titleEvents = historyByTitle.get(titleId) || [];

    const eligibleEvents = titleEvents.filter(
        (event) =>
            event.status === 'finished' ||
            event.status === 'abandoned'
    );

    let added = 0;

    for (const event of eligibleEvents) {

        if (added >= 6) {
            break;
        }

        if (createReview(event)) {
            added++;
        }
    }

    if (added < 6) {
        throw new Error(
            'Could not create six reviews for title ' + titleId
        );
    }
}


// -----------------------------------------------------------------------------
// 8.2 Add additional reviews until there are 6,000
// -----------------------------------------------------------------------------

const eligibleHistory = history.filter(
    (event) =>
        event.status === 'finished' ||
        event.status === 'abandoned'
);

// Shuffle deterministically.
for (let i = eligibleHistory.length - 1; i > 0; i--) {

    const j = randomInt(0, i);

    const temp = eligibleHistory[i];
    eligibleHistory[i] = eligibleHistory[j];
    eligibleHistory[j] = temp;
}

for (const event of eligibleHistory) {

    if (reviews.length >= N_REVIEWS) {
        break;
    }

    createReview(event);
}

if (reviews.length !== N_REVIEWS) {
    throw new Error(
        'Expected ' + N_REVIEWS +
        ' reviews but generated ' + reviews.length
    );
}

lib.reviews.insertMany(reviews);

print('Inserted ' + reviews.length + ' reviews.');


// =============================================================================
// 9. CREATE INDEXES
// =============================================================================

// One profile per member.
lib.member_profiles.createIndex(
    { memberNumber: 1 },
    { unique: true, name: 'member_number_unique' }
);

// Supports nested interest queries.
lib.member_profiles.createIndex(
    {
        'interests.topic': 1,
        'interests.weight': 1
    },
    { name: 'interest_topic_weight' }
);

// Supports member history lookups and date sorting.
lib.reading_history.createIndex(
    {
        memberNumber: 1,
        borrowedAt: -1
    },
    { name: 'member_history_date' }
);

// Supports filtering history by title.
lib.reading_history.createIndex(
    { titleId: 1 },
    { name: 'history_title' }
);

// Supports review queries by title and rating.
lib.reviews.createIndex(
    {
        titleId: 1,
        rating: -1
    },
    { name: 'review_title_rating' }
);

// Required for Q8 text search.
lib.reviews.createIndex(
    {
        title: 'text',
        text: 'text'
    },
    { name: 'review_text_search' }
);

print('\nIndexes created successfully.');


// =============================================================================
// 10. DATA CONSISTENCY CHECKS
// =============================================================================

print('\n========================================');
print(' DATA CONSISTENCY CHECKS');
print('========================================');

// Check that profile statistics agree with actual history.

const inconsistentStats = [];

for (const profile of profiles) {

    const memberEvents = historyByMember.get(profile._id) || [];

    const actualBorrowed = memberEvents.length;

    const actualFinished = memberEvents.filter(
        (event) => event.status === 'finished'
    ).length;

    if (
        profile.stats.booksBorrowed !== actualBorrowed ||
        profile.stats.booksFinished !== actualFinished
    ) {
        inconsistentStats.push(profile.memberNumber);
    }
}

// Check that every review has a matching history event.
let reviewsWithoutHistory = 0;

for (const review of reviews) {

    const memberId = Number(review.memberNumber.substring(2));

    const key = pairKey(memberId, review.titleId);

    if (!existingMemberTitlePairs.has(key)) {
        reviewsWithoutHistory++;
    }
}

// Check recentReads ordering and size.
let invalidRecentReads = 0;

for (const profile of profiles) {

    if (profile.recentReads.length > 10) {
        invalidRecentReads++;
    }

    for (let i = 1; i < profile.recentReads.length; i++) {

        if (
            profile.recentReads[i - 1].borrowedAt <
            profile.recentReads[i].borrowedAt
        ) {
            invalidRecentReads++;
            break;
        }
    }
}

printjson({
    profilesWithIncorrectStatistics: inconsistentStats.length,
    reviewsWithoutMatchingHistory: reviewsWithoutHistory,
    profilesWithInvalidRecentReads: invalidRecentReads
});


// =============================================================================
// 11. FINAL DATA SUMMARY
// =============================================================================

print('\n========================================');
print(' COMPONENT B - DATA SUMMARY');
print('========================================');

const profileCount = lib.member_profiles.countDocuments();
const historyCount = lib.reading_history.countDocuments();
const reviewCount = lib.reviews.countDocuments();

printjson({
    member_profiles: profileCount,
    reading_history: historyCount,
    reviews: reviewCount,
    totalDocuments: profileCount + historyCount + reviewCount
});


// =============================================================================
// 12. PERFORMANCE EVALUATION
// =============================================================================

// This section demonstrates how indexes affect query execution.
//
// executionStats provides:
// - nReturned: documents returned by the query
// - totalKeysExamined: index keys examined
// - totalDocsExamined: documents examined
// - executionTimeMillis: execution time reported by MongoDB
//
// These are measurements from the current execution, not guaranteed
// benchmark results. Run the script several times for comparisons.

function showExecutionStats(label, explanation) {

    print('\n--- ' + label + ' ---');

    const stats = explanation.executionStats;

    printjson({
        nReturned: stats.nReturned,
        totalKeysExamined: stats.totalKeysExamined,
        totalDocsExamined: stats.totalDocsExamined,
        executionTimeMillis: stats.executionTimeMillis
    });

    print('Winning plan:');
    printjson(explanation.queryPlanner.winningPlan);
}


// -----------------------------------------------------------------------------
// Performance test 1: Find one member by unique member number.
// Expected: use member_number_unique index.
// -----------------------------------------------------------------------------

const explainQ1 = lib.member_profiles
    .find({ memberNumber: 'M-1001' })
    .explain('executionStats');

showExecutionStats(
    'Performance test 1 - Member profile lookup',
    explainQ1
);


// -----------------------------------------------------------------------------
// Performance test 2: Search nested interests.
// Expected: use interest_topic_weight index.
// -----------------------------------------------------------------------------

const explainQ2 = lib.member_profiles
    .find({
        interests: {
            $elemMatch: {
                topic: 'Science fiction',
                weight: { $gte: 0.3 }
            }
        }
    })
    .explain('executionStats');

showExecutionStats(
    'Performance test 2 - Nested interest search',
    explainQ2
);


// -----------------------------------------------------------------------------
// Performance test 3: Find one member's reading history.
// Expected: use member_history_date index.
// -----------------------------------------------------------------------------

const explainQ3 = lib.reading_history
    .find({ memberNumber: 'M-1001' })
    .sort({ borrowedAt: -1 })
    .explain('executionStats');

showExecutionStats(
    'Performance test 3 - Member reading history',
    explainQ3
);


// -----------------------------------------------------------------------------
// Performance test 4: Find reviews for one title.
// Expected: use review_title_rating index.
// -----------------------------------------------------------------------------

const explainQ4 = lib.reviews
    .find({ titleId: 1 })
    .sort({ rating: -1 })
    .explain('executionStats');

showExecutionStats(
    'Performance test 4 - Reviews by title',
    explainQ4
);


// =============================================================================
// END
// =============================================================================

print('\n========================================');
print(' COMPONENT B INITIALIZATION COMPLETED');
print('========================================');
