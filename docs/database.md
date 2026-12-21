# Database design

MongoDB with Mongoose. Five collections; arrows point from the document that stores the reference.

```mermaid
erDiagram
    USER {
        ObjectId _id
        string username "unique, 3-20 word characters"
        string email "unique, lowercase"
        string password "bcrypt hash, never returned"
        string avatar
        string bio "max 300"
        date createdAt
        date updatedAt
    }
    COMMUNITY {
        ObjectId _id
        string name "unique, 3-21 word characters"
        string description "max 500"
        ObjectId creator "moderator"
        ObjectId[] members
        date createdAt
        date updatedAt
    }
    POST {
        ObjectId _id
        string title "max 300"
        string content "max 40000"
        ObjectId community
        ObjectId author
        object[] media "type image or video, url, Cloudinary publicId"
        ObjectId[] upvotes
        ObjectId[] downvotes
        int score "upvotes minus downvotes"
        date createdAt
        date updatedAt
    }
    COMMENT {
        ObjectId _id
        string text "max 10000"
        ObjectId author
        ObjectId post
        ObjectId parentComment "null for top level"
        bool deleted
        date createdAt
        date updatedAt
    }
    MESSAGE {
        ObjectId _id
        ObjectId sender
        ObjectId receiver
        string text "max 2000"
        date createdAt
        date updatedAt
    }

    USER ||--o{ COMMUNITY : creates
    USER }o--o{ COMMUNITY : "member of"
    COMMUNITY ||--o{ POST : contains
    USER ||--o{ POST : writes
    USER }o--o{ POST : "votes on"
    POST ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    COMMENT ||--o{ COMMENT : "replies to"
    USER ||--o{ MESSAGE : sends
    USER ||--o{ MESSAGE : receives
```

## Design decisions

- Voting stores voter ids in `upvotes` and `downvotes` on the post and a cached `score`. One aggregation-pipeline update adds the user to one array, removes them from the other and recomputes `score`. MongoDB applies a single-document update atomically, so concurrent votes cannot give one user two votes, and `score` cannot drift from the arrays.
- `score` is stored so the Top sort can use an index instead of computing array sizes for every request.
- Comments reference their parent instead of embedding replies. Any depth of nesting works, and a page loads all comments of a post with one indexed query and builds the tree in the browser.
- An author's delete of a comment that has replies sets `deleted` and keeps the row, so the replies keep their parent.
- Membership is an array of user ids on the community. Join uses `$addToSet` and leave uses `$pull`, both atomic.

## Indexes

| Collection | Index | Used by |
|---|---|---|
| users | `username` unique, `email` unique | login, profile, search |
| communities | `name` unique, `members` | community pages, joined feed |
| posts | `createdAt, _id` and `score, createdAt, _id` | home feed, New and Top |
| posts | `community, createdAt, _id` and `community, score, createdAt, _id` | community feed |
| posts | `author, createdAt` | profile feed |
| comments | `post, createdAt` and `parentComment` | comment list, reply checks |
| messages | `sender, receiver, createdAt` | chat history |
