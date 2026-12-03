

const lib = db.getSiblingDB("library");


// 1. Configuration


const N_MEMBERS = 1000;
const N_TITLES = 300;
const N_HISTORY = 12000;
const N_REVIEWS = 6000;

const RANDOM_SEED = 20260202;
let randomSeed = RANDOM_SEED;

function random() {
    randomSeed = (1664525 * randomSeed + 1013904223) >>> 0;
    return randomSeed / 4294967296;
}


//generates a random integer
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

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = randomInt(0, i);
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}


// 2. Reference values


const branches = ["CENTRAL", "EAST", "WEST"];

const allGenres = [
    "Fantasy",
    "Science fiction",
    "Mystery",
    "History",
    "Gothic",
    "Literary fiction",
    "Adventure",
    "Romance",
    "Coming of age"
];

const allFormats = ["print", "ebook", "audiobook"];
const allLanguages = ["en", "fr", "ar"];

const reviewTexts = [
    "Beautiful prose and an unforgettable story.",
    "A fascinating book with memorable characters.",
    "A brilliant story with thought-provoking ideas.",
    "The writing is excellent and the plot is engaging.",
    "A classic book that deserves to be read again.",
    "An interesting story with a powerful message.",
    "Beautiful prose makes this book a pleasure to read.",
    "A wonderful book with an unexpected ending.",
    "The characters are realistic and well developed.",
    "A good book, although some chapters are slow."
];


// 3. Remove previous Component B data


["member_profiles", "reading_history", "reviews"].forEach((name) => {
    lib.getCollection(name).drop();
});


// 4. Create collections with schema validation


lib.createCollection("member_profiles", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: [
                "_id",
                "memberNumber",
                "fullName",
                "preferences",
                "interests"
            ],
            properties: {
                _id: { bsonType: "int" },
                memberNumber: { bsonType: "string" },
                fullName: { bsonType: "string" },
                preferences: {
                    bsonType: "object",
                    required: ["genres"],
                    properties: {
                        genres: {
                            bsonType: "array",
                            items: { bsonType: "string" },
                            maxItems: 9
                        },
                        formats: {
                            bsonType: "array",
                            items: { bsonType: "string" }
                        },
                        languages: {
                            bsonType: "array",
                            items: { bsonType: "string" }
                        },
                        notifications: { bsonType: "string" },
                        readingGoal: { bsonType: "int" },
                        accessibility: { bsonType: "object" }
                    }
                },
                interests: {
                    bsonType: "array",
                    items: {
                        bsonType: "object",
                        required: ["topic", "weight"],
                        properties: {
                            topic: { bsonType: "string" },
                            weight: {
                                bsonType: "number",
                                minimum: 0,
                                maximum: 1
                            },
                            source: { bsonType: "string" }
                        }
                    }
                },
                recommendations: { bsonType: "object" },
                recentReads: {
                    bsonType: "array",
                    maxItems: 10
                },
                stats: { bsonType: "object" }
            }
        }
    },
    validationLevel: "strict"
});

lib.createCollection("reading_history", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: [
                "memberId",
                "memberNumber",
                "titleId",
                "borrowedAt",
                "status"
            ],
            properties: {
                memberId: { bsonType: "int" },
                memberNumber: { bsonType: "string" },
                titleId: { bsonType: "int" },
                title: { bsonType: "string" },
                genres: {
                    bsonType: "array",
                    items: { bsonType: "string" }
                },
                branchCode: { bsonType: "string" },
                borrowedAt: { bsonType: "date" },
                returnedAt: {
                    bsonType: ["date", "null"]
                },
                status: {
                    enum: ["reading", "finished", "abandoned"]
                },
                progressPct: {
                    bsonType: "int",
                    minimum: 0,
                    maximum: 100
                },
                format: { bsonType: "string" }
            }
        }
    },
    validationLevel: "strict"
});

lib.createCollection("reviews", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: [
                "titleId",
                "title",
                "memberNumber",
                "rating",
                "createdAt"
            ],
            properties: {
                titleId: { bsonType: "int" },
                title: { bsonType: "string" },
                memberNumber: { bsonType: "string" },
                rating: {
                    bsonType: "int",
                    minimum: 1,
                    maximum: 5
                },
                text: { bsonType: "string" },
                genres: {
                    bsonType: "array",
                    items: { bsonType: "string" }
                },
                tags: {
                    bsonType: "array",
                    maxItems: 5,
                    items: { bsonType: "string" }
                },
                helpfulVotes: { bsonType: "int" },
                createdAt: { bsonType: "date" },
                spoiler: { bsonType: "bool" },
                editionFormat: { bsonType: "string" }
            }
        }
    },
    validationLevel: "strict"
});


// 5. Create the title catalogue


const titles = [
    {
        titleId: 1,
        title: "A Wizard of Earthsea",
        genres: ["Fantasy", "Coming of age"]
    },
    {
        titleId: 2,
        title: "Things Fall Apart",
        genres: ["Literary fiction", "History"]
    },
    {
        titleId: 3,
        title: "Frankenstein",
        genres: ["Gothic", "Science fiction"]
    },
    {
        titleId: 4,
        title: "The Dragon Path",
        genres: ["Fantasy", "Adventure"]
    }
];

while (titles.length < N_TITLES) {
    const titleId = titles.length + 1;
    const firstGenre = pick(allGenres);
    let secondGenre = pick(allGenres);

    while (secondGenre === firstGenre) {
        secondGenre = pick(allGenres);
    }

    titles.push({
        titleId: titleId,
        title: `Book ${String(titleId).padStart(3, "0")}`,
        genres: [firstGenre, secondGenre]
    });
}

const titleById = new Map(
    titles.map((book) => [book.titleId, book])
);


// 6. Generate reading history


const history = [];
const existingMemberTitlePairs = new Set();

function addHistory(memberId, titleId, status, borrowedAt, branchCode) {
    const pairKey = `${memberId}-${titleId}`;

    if (existingMemberTitlePairs.has(pairKey)) {
        return false;
    }

    const book = titleById.get(titleId);
    if (!book) {
        throw new Error(`Unknown title ID: ${titleId}`);
    }

    let returnedAt = null;
    let progressPct = randomInt(5, 95);

    if (status === "finished") {
        returnedAt = new Date(
            borrowedAt.getTime() +
            randomInt(5, 40) * 24 * 60 * 60 * 1000
        );
        progressPct = 100;
    } else if (status === "abandoned") {
        progressPct = randomInt(10, 80);
    }

    history.push({
        memberId: memberId,
        memberNumber: `M-${String(1000 + memberId)}`,
        titleId: titleId,
        title: book.title,
        genres: book.genres,
        branchCode: branchCode || pick(branches),
        borrowedAt: borrowedAt,
        returnedAt: returnedAt,
        status: status,
        progressPct: progressPct,
        format: pick(allFormats)
    });

    existingMemberTitlePairs.add(pairKey);
    return true;
}

// Manually defined reading history for the first three members.
addHistory(1, 1, "reading", new Date("2026-12-01"), "CENTRAL");
addHistory(1, 2, "finished", new Date("2025-02-10"), "CENTRAL");

addHistory(2, 1, "finished", new Date("2025-03-12"), "EAST");
addHistory(2, 3, "finished", new Date("2025-04-10"), "EAST");
addHistory(2, 2, "finished", new Date("2025-06-01"), "EAST");

addHistory(3, 3, "finished", new Date("2025-07-01"), "CENTRAL");
addHistory(3, 2, "abandoned", new Date("2025-08-01"), "CENTRAL");
addHistory(3, 1, "finished", new Date("2025-09-01"), "CENTRAL");

// Guarantee at least six finished readers for every title.
for (const book of titles) {
    let finishedCount = history.filter(
        (event) =>
            event.titleId === book.titleId &&
            event.status === "finished"
    ).length;

    for (
        let memberId = 1;
        memberId <= N_MEMBERS && finishedCount < 6;
        memberId++
    ) {
        const inserted = addHistory(
            memberId,
            book.titleId,
            "finished",
            randomDate(
                new Date("2025-01-01"),
                new Date("2026-10-01")
            )
        );

        if (inserted) {
            finishedCount++;
        }
    }

    if (finishedCount < 6) {
        throw new Error(
            `Could not create six finished readers for title ${book.titleId}`
        );
    }
}

// Generate the remaining unique reading events.
while (history.length < N_HISTORY) {
    const memberId = randomInt(1, N_MEMBERS);
    const titleId = randomInt(1, N_TITLES);

    const statusRoll = random();
    let status;

    if (statusRoll < 0.70) {
        status = "finished";
    } else if (statusRoll < 0.88) {
        status = "abandoned";
    } else {
        status = "reading";
    }

    const borrowedAt =
        status === "reading"
            ? randomDate(
                new Date("2026-01-01"),
                new Date("2026-12-02")
            )
            : randomDate(
                new Date("2025-01-01"),
                new Date("2026-11-30")
            );

    addHistory(memberId, titleId, status, borrowedAt);
}


// 7. Organize history by member and by title


const historyByMember = new Map();
const historyByTitle = new Map();

for (const event of history) {
    if (!historyByMember.has(event.memberId)) {
        historyByMember.set(event.memberId, []);
    }

    if (!historyByTitle.has(event.titleId)) {
        historyByTitle.set(event.titleId, []);
    }

    historyByMember.get(event.memberId).push(event);
    historyByTitle.get(event.titleId).push(event);
}


// 8. Generate member profiles


const manualProfiles = {
    1: {
        fullName: "Amina Benali",
        preferences: {
            genres: ["History", "Science fiction"],
            formats: ["print", "audiobook"],
            languages: ["en", "ar"],
            notifications: "SMS",
            readingGoal: 24
        },
        interests: [
            { topic: "Science fiction", weight: 0.6, source: "selected" },
            { topic: "History", weight: 0.4, source: "selected" }
        ],
        recommendationTitleId: 3
    },

    2: {
        fullName: "Youssef Haddad",
        preferences: {
            genres: ["Mystery"],
            formats: ["print"],
            languages: ["fr"]
        },
        interests: [
            { topic: "Mystery", weight: 0.7, source: "selected" },
            { topic: "Science fiction", weight: 0.35, source: "reading_history" }
        ],
        recommendationTitleId: 4
    },

    3: {
        fullName: "Leila Mansouri",
        preferences: {
            genres: ["Science fiction", "Gothic"],
            formats: ["audiobook", "ebook"],
            languages: ["ar", "en"],
            notifications: "SMS",
            accessibility: {
                largePrint: true,
                fontSize: "large"
            }
        },
        interests: [
            { topic: "Science fiction", weight: 0.45, source: "selected" },
            { topic: "Gothic", weight: 0.55, source: "selected" }
        ],
        recommendationTitleId: 4
    }
};

const profiles = [];

for (let memberId = 1; memberId <= N_MEMBERS; memberId++) {
    const memberNumber = `M-${String(1000 + memberId)}`;
    const memberHistory = historyByMember.get(memberId) || [];

    let profile;

    if (manualProfiles[memberId]) {
        profile = manualProfiles[memberId];
    } else {
        const preferredGenres = [...new Set([
            pick(allGenres),
            pick(allGenres)
        ])];

        const interests = preferredGenres.map((genre) => ({
            topic: genre,
            weight: Number((0.3 + random() * 0.7).toFixed(2)),
            source: "inferred"
        }));

        const readTitleIds = new Set(
            memberHistory.map((event) => event.titleId)
        );

        const recommendedBook = titles.find(
            (book) =>
                !readTitleIds.has(book.titleId) &&
                book.genres.some((genre) =>
                    preferredGenres.includes(genre)
                )
        ) || titles.find(
            (book) => !readTitleIds.has(book.titleId)
        );

        if (!recommendedBook) {
            throw new Error(
                `No unread recommendation available for member ${memberId}`
            );
        }

        profile = {
            fullName: `Member ${memberId}`,
            preferences: {
                genres: preferredGenres,
                formats: [...new Set([pick(allFormats)])],
                languages: [...new Set([pick(allLanguages)])],
                notifications: random() < 0.5 ? "Email" : "SMS",
                readingGoal: randomInt(6, 36),
                accessibility: {
                    largePrint: random() < 0.1
                }
            },
            interests: interests,
            recommendationTitleId: recommendedBook.titleId
        };
    }

    const recentReads = [...memberHistory]
        .sort((a, b) => b.borrowedAt - a.borrowedAt)
        .slice(0, 10)
        .map((event) => ({
            titleId: event.titleId,
            title: event.title,
            status: event.status,
            borrowedAt: event.borrowedAt
        }));

    profiles.push({
        _id: memberId,
        memberNumber: memberNumber,
        fullName: profile.fullName,
        preferences: profile.preferences,
        interests: profile.interests,
        recommendations: {
            titleId: profile.recommendationTitleId,
            reason: "Based on reading interests and preferences"
        },
        recentReads: recentReads,
        stats: {
            borrowed: memberHistory.length,
            finished: memberHistory.filter(
                (event) => event.status === "finished"
            ).length
        }
    });
}

lib.member_profiles.insertMany(profiles);


// 9. Generate reviews


const reviews = [];
const reviewedMemberTitlePairs = new Set();

function createReview(event) {
    if (
        event.status !== "finished" &&
        event.status !== "abandoned"
    ) {
        return false;
    }

    const pairKey = `${event.memberId}-${event.titleId}`;

    if (reviewedMemberTitlePairs.has(pairKey)) {
        return false;
    }

    const createdAt = new Date(
        event.borrowedAt.getTime() +
        randomInt(1, 45) * 24 * 60 * 60 * 1000
    );

    const tags = [...new Set([
        pick(["engaging", "emotional", "informative", "slow", "exciting"]),
        pick(["memorable", "thought-provoking", "well-written", "classic"])
    ])];

    reviews.push({
        titleId: event.titleId,
        title: event.title,
        memberNumber: event.memberNumber,
        rating: randomInt(3, 5),
        text: pick(reviewTexts),
        genres: event.genres,
        tags: tags,
        helpfulVotes: randomInt(0, 50),
        createdAt: createdAt,
        spoiler: random() < 0.1,
        editionFormat: event.format
    });

    reviewedMemberTitlePairs.add(pairKey);
    return true;
}

// Guarantee at least six reviews for every title.
for (const book of titles) {
    let reviewCount = reviews.filter(
        (review) => review.titleId === book.titleId
    ).length;

    const eligibleEvents = historyByTitle.get(book.titleId) || [];

    for (
        const event of eligibleEvents
            .filter((item) =>
                item.status === "finished" ||
                item.status === "abandoned"
            )
    ) {
        if (reviewCount >= 6) {
            break;
        }

        if (createReview(event)) {
            reviewCount++;
        }
    }

    if (reviewCount < 6) {
        throw new Error(
            `Could not create six reviews for title ${book.titleId}`
        );
    }
}

// Fill the remaining review documents.
const eligibleHistory = shuffle(
    history.filter(
        (event) =>
            event.status === "finished" ||
            event.status === "abandoned"
    )
);

for (const event of eligibleHistory) {
    if (reviews.length >= N_REVIEWS) {
        break;
    }

    createReview(event);
}

if (reviews.length !== N_REVIEWS) {
    throw new Error(
        `Expected ${N_REVIEWS} reviews, generated ${reviews.length}`
    );
}

lib.reviews.insertMany(reviews);


// 10. Create indexes


lib.member_profiles.createIndex(
    { memberNumber: 1 },
    { unique: true }
);

lib.member_profiles.createIndex({
    "interests.topic": 1,
    "interests.weight": 1
});

lib.reading_history.createIndex({
    memberNumber: 1,
    borrowedAt: -1
});

lib.reading_history.createIndex({
    titleId: 1
});

lib.reviews.createIndex({
    titleId: 1,
    rating: -1
});

lib.reviews.createIndex({
    title: "text",
    text: "text"
});


// 11. Check data consistency


const profileCount = lib.member_profiles.countDocuments();
const historyCount = lib.reading_history.countDocuments();
const reviewCount = lib.reviews.countDocuments();

const profilesWithTooManyRecentReads =
    lib.member_profiles.countDocuments({
        $expr: {
            $gt: [{ $size: "$recentReads" }, 10]
        }
    });

const reviewsWithoutMatchingHistory = lib.reviews.aggregate([
    {
        $lookup: {
            from: "reading_history",
            let: {
                reviewMember: "$memberNumber",
                reviewTitle: "$titleId"
            },
            pipeline: [
                {
                    $match: {
                        $expr: {
                            $and: [
                                { $eq: ["$memberNumber", "$$reviewMember"] },
                                { $eq: ["$titleId", "$$reviewTitle"] }
                            ]
                        }
                    }
                }
            ],
            as: "matchingHistory"
        }
    },
    {
        $match: {
            matchingHistory: { $size: 0 }
        }
    },
    { $count: "total" }
]).toArray();

const missingHistoryCount =
    reviewsWithoutMatchingHistory.length > 0
        ? reviewsWithoutMatchingHistory[0].total
        : 0;


// 12. Display final results


print("\n========================================");
print("MONGODB COMPONENT B — SEED COMPLETED");
print("========================================");

print(`Member profiles: ${profileCount}`);
print(`Reading history: ${historyCount}`);
print(`Reviews: ${reviewCount}`);

print("\nConsistency checks:");
print(`Profiles with more than 10 recent reads: ${profilesWithTooManyRecentReads}`);
print(`Reviews without matching reading history: ${missingHistoryCount}`);

print("\nIndexes created:");
print("member_profiles: memberNumber, interests.topic + interests.weight");
print("reading_history: memberNumber + borrowedAt, titleId");
print("reviews: titleId + rating, text index");

if (
    profileCount !== N_MEMBERS ||
    historyCount !== N_HISTORY ||
    reviewCount !== N_REVIEWS ||
    profilesWithTooManyRecentReads !== 0 ||
    missingHistoryCount !== 0
) {
    throw new Error("Seed validation failed. Check the results above.");
}

print("\nAll seed checks passed.");
