# Reddit Clone

A Reddit-style forum built with MongoDB, Express, React and Node for CSE343 Web Development.

## Features

- Accounts with JWT login, profiles with avatar and bio
- Communities with join and leave; the creator moderates and can remove posts and comments
- Posts with images or video, a home feed of joined communities or all posts, New and Top sorting, ten posts per page
- One vote per user per post, safe under concurrent requests
- Nested comments; deleting your own comment leaves "[deleted]" so replies survive
- AI post summaries with Google Gemini 3.5 Flash-Lite
- Search over users and community names
- Private real-time chat with Socket.IO and message notifications
- A sidebar of sample headlines (fixed demo data, not a live news feed)

## Stack

| Part | Technology |
|---|---|
| Frontend | React 19, React Router, Vite 7, plain CSS |
| Backend | Node 20.19+, Express 5, Mongoose 9, Socket.IO 4 |
| Database | MongoDB Atlas |
| Media | Cloudinary |
| AI | Google Gemini 3.5 Flash-Lite |

## Run it locally

1. Backend

   ```bash
   cd reddit-clone-backend
   cp .env.example .env    # fill in MONGO_URI, JWT_SECRET and the optional keys
   npm ci
   npm run dev
   ```

2. Frontend

   ```bash
   cd reddit-clone-frontend
   cp .env.example .env    # VITE_API_URL=http://localhost:5000
   npm ci
   npm run dev
   ```

3. Open http://localhost:5173.

The server refuses to start without `MONGO_URI` and `JWT_SECRET`. Uploads need the Cloudinary keys and summaries need `GEMINI_API_KEY`; everything else works without them.

## Tests

```bash
cd reddit-clone-backend && npm test     # API tests against a throwaway database named reddit_test_*
cd reddit-clone-frontend && npm test    # helper tests
```

Backend tests read `TEST_MONGO_URI` (or `MONGO_URI`) from `reddit-clone-backend/.env`, create a random database, and drop it afterwards.

Use an isolated local MongoDB server for tests. Without a MongoDB URI, database-dependent tests are skipped; a green command alone does not confirm those tests ran.

## Upgrading an existing database

Deploy the v2 backend and frontend together: the login, profile, feed and vote response formats changed.

Before connecting v2 to an existing database, back up the database and pause application writes. In `reddit-clone-backend`, set `MONGO_URI` for that database and run:

```bash
npm run migrate:legacy               # inspect only; makes no changes
npm run migrate:legacy -- --apply    # normalize emails, initialize comment flags, recalculate scores
```

The migration rejects email addresses that would collide after trimming and lowercasing, before making any writes. Resolve duplicate accounts deliberately and rerun. The migration is repeatable, but its writes are not one transaction; keep the backup until the upgrade is verified. No database is migrated automatically at startup.

Older media URLs beginning with `/uploads/` need their original files and URL path preserved or an explicit move to Cloudinary. This version does not serve the old local upload directory.

## Documentation

- API: [docs/openapi.yaml](docs/openapi.yaml), including the Socket.IO events
- Database: [docs/database.md](docs/database.md)
- Deployment: [DEPLOYMENT.md](DEPLOYMENT.md)
- Contributions: [docs/CONTRIBUTIONS.md](docs/CONTRIBUTIONS.md)

## Project layout

```text
reddit-clone-backend/
  app.js            Express app and routes
  server.js         startup, database and sockets
  config/           required settings check
  middleware/       auth, optional auth, central error handler
  models/           User, Community, Post, Comment, Message
  routes/           one router per resource
  services/         Cloudinary uploads, Gemini summaries
  sockets/          chat events
  scripts/          legacy-data migration and score backfill
  tests/            node:test suites
reddit-clone-frontend/
  src/api/          HTTP client, socket, community calls
  src/components/   cards, feed, navbar, sidebars
  src/hooks/        data loading and click-outside helpers
  src/pages/        one component per route
  src/utils/        avatar, membership, time helpers
docs/               API, database, contributions
```
