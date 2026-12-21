# Deployment guide

The app has three parts: MongoDB Atlas (database), Render (API and sockets), Vercel (React frontend).

## 1. Database (Atlas)

1. Create a database user with a simple password (letters and numbers).
2. Network Access: add `0.0.0.0/0` so the hosted API can connect.
3. Copy the connection string and add a database name, for example `.../redditclone?retryWrites=true&w=majority`.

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

## 4. After the first deployment

Run once against the production database so older posts get a vote score:

```
npm run migrate:scores
```

with `MONGO_URI` set to the production string.

## Checks

- Sign up, log in, create a community and a post.
- Vote from two accounts and confirm the score.
- Open two browsers and exchange chat messages.
- Free Render services sleep when idle, so open the API address before a demo.
