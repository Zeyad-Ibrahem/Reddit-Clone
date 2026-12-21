# Deployment guide

The app has three parts: MongoDB Atlas (database), Render (API and sockets), Vercel (React frontend).

## 1. Database (Atlas)

1. Create a dedicated database user with a unique, strong password and access only to the application's database.
2. In Network Access, allow the backend host's outbound IP addresses. Keep the allowlist as narrow as your hosting setup supports.
3. Copy the connection string and add a database name, for example `.../redditclone?retryWrites=true&w=majority`. URL-encode special characters in the username and password rather than weakening the password.

## 2. Backend (Render)

1. Push the repository to GitHub.
2. In Render choose New, then Blueprint, and select the repository. `render.yaml` describes the service.
3. Fill in the variables Render asks for:

| Variable | Value |
|---|---|
| `MONGO_URI` | the Atlas string from step 1 |
| `FRONTEND_URL` | the Vercel address from step 3 (set it after the frontend exists) |
| `GEMINI_API_KEY` | key for the AI summary |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary uploads |

`JWT_SECRET` is generated automatically.

4. Open the Render address. The page shows `Reddit Clone API is running!`.

## 3. Frontend (Vercel)

1. Import the repository and set the root directory to `reddit-clone-frontend`.
2. Add `VITE_API_URL` with the Render address, without a trailing slash.
3. Deploy. `vercel.json` makes direct links such as `/post/123` work after a refresh.
4. Copy the Vercel address into `FRONTEND_URL` on Render and redeploy the API.

## 4. Existing data and verification

For an existing database, follow the backup, paused-writes and migration steps in [README.md](README.md#upgrading-an-existing-database) before switching the application over. Run from `reddit-clone-backend` with `MONGO_URI` set to the intended database:

```
npm run migrate:legacy
npm run migrate:legacy -- --apply
```

The first command is a dry run; the second applies the changes. A new empty database needs no legacy migration. Deploy the backend and frontend from the same version.

## Checks

- Sign up, log in, create a community and a post.
- Vote from two accounts and confirm the score.
- Open two browsers and exchange chat messages.
- Free Render services sleep when idle, so open the API address before a demo.
