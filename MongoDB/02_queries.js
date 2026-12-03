


const lib = db.getSiblingDB("library");


// Q1. Retrieve a member's complete reading profile



const q1 = lib.member_profiles.findOne({
    memberNumber: "M-1001"
});

printjson(q1);



// Q2. Find members interested in Science fiction



const q2 = lib.member_profiles.find(
    {
        interests: {
            $elemMatch: {
                topic: "Science fiction",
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
).limit(10);

q2.forEach((member) => printjson(member));



// Q3. Calculate average review rating for each genre

// Aggregation stages:
//   $unwind  -> separate each review's genres
//   $group   -> calculate average rating and review count per genre
//   $sort    -> show the highest-rated genres first
//   $limit   -> display the top 10 genres


const q3 = lib.reviews.aggregate([
    {
        $unwind: "$genres"
    },
    {
        $group: {
            _id: "$genres",
            averageRating: { $avg: "$rating" },
            reviewCount: { $sum: 1 }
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
            averageRating: { $round: ["$averageRating", 2] },
            reviewCount: 1
        }
    }
]);

q3.forEach((genre) => printjson(genre));



// Q4. Find the five most active readers during 2025

// $match  -> select reading events from 2025
// $group  -> count events for each member
// $sort   -> rank members by activity
// $limit  -> keep the top five
// $lookup -> retrieve their profile from member_profiles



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
            totalEvents: { $sum: 1 },
            finishedBooks: {
                $sum: {
                    $cond: [
                        { $eq: ["$status", "finished"] },
                        1,
                        0
                    ]
                }
            }
        }
    },
    {
        $sort: {
            totalEvents: -1,
            finishedBooks: -1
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
            finishedBooks: 1
        }
    }
]);

q4.forEach((member) => printjson(member));


// Q5. Search reviews containing the words "beautiful prose"

// Uses the text index created in 01_seed.js.
// $text searches the indexed title and text fields.
// $meta returns the text-search relevance score.



const q5 = lib.reviews.find(
    {
        $text: {
            $search: "\"beautiful prose\""
        }
    },
    {
        title: 1,
        memberNumber: 1,
        rating: 1,
        text: 1,
        score: { $meta: "textScore" }
    }
).sort({
    score: { $meta: "textScore" }
}).limit(10);

q5.forEach((review) => printjson(review));

print("\n========== ALL FIVE QUERIES COMPLETED ==========");
