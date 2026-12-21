# For Zeyad: what changed in your files

Yehia made these fixes in your files with AI help, so the whole app works the same way. Please read each one before the discussion. You will be asked about your stages, and you need to be able to explain this code. `docs/CONTRIBUTIONS.md` is a draft; edit your section and confirm it.

## Contracts that changed
- Login returns `{ token, user }`, where `user` is `{ _id, username, email, avatar, bio }`. A wrong email or password now returns 401 instead of 400.
- `PUT /api/users/profile` returns `{ user, token }`. The new token matters because the token carries the username.
- `/api/auth/seed` is gone.
- `GET /api/posts/user/:username` is paged like the other feeds: `{ posts, page, totalPages, total }`.
- `GET /api/posts?feed=joined` returns only posts from communities the user joined. It needs a token.
- Feed posts include `commentCount`.
- The summary returns 502 with "The AI summary is unavailable right now" when Gemini fails.
- Any unknown `/api` path returns JSON 404 "Route not found".

## Backend
- `config/env.js`: the server refuses to start without `MONGO_URI` and `JWT_SECRET`.
- `services/uploads.js`: Cloudinary setup lives in one place. Deleting a post also deletes its uploaded files, using the stored `publicId`.
- `services/summarizer.js`: the Gemini call is out of the route.
- `utils/tokens.js`: one `signToken` used by login and profile update.
- `models/User.js`: username rule (3 to 20 letters, numbers or underscores), lowercase unique email, bio up to 300 characters, the password is never selected by default, and a `toAccountJSON()` method.
- `routes/auth.js`: passwords need 8 or more characters. Duplicates go to the central error handler as 409.
- `routes/user.js`: no try/catch (Express 5 forwards async errors). The public profile hides the email.
- `routes/search.js`: the query is escaped, so `(` no longer crashes it. Users and communities are searched in parallel.
- `routes/post.js`: only members can post. Post edits can clear the body. Deleting a post also deletes its comments. Rewritten without comments or try/catch.
- `models/Post.js`: the unused embedded comments array is gone, and title and content have length limits.

## Frontend
- Light Reddit layout in plain CSS. The dark theme variables and all inline styles are gone.
- Shared code: `api/client.js` (one axios instance and error messages), `hooks/useResource.js`, `hooks/useClickOutside.js`, `utils/time.js` ("3h ago").
- New components: `PostFeed`, `FeedControls`, `VoteButtons`, `PostMedia`, `PostEditor`, `SearchBox`, `NotificationBell`, `Icons`, `RequireAuth`.
- Pages that need a login redirect to `/login` and come back after login.
- Home has "Your communities" and "All" tabs. Profile has a bio. There is a 404 page.
- No `alert`, `console.log` or `location.reload` left in `src`.
- Vite is pinned to 7. The Vite 8 beta did not build on Windows.

## Tests for your parts
`auth.test.js`, `user.test.js`, `search.test.js`, `posts.test.js`, `config.test.js`, plus `src/utils/*.test.js` in the frontend. Run `npm test` in both folders.

## Audit fixes in your files
- Upload problems return 400 with a reason: too many files, a file over the limit, or a format Cloudinary rejects. Post files stop at 50 MB and avatars at 5 MB.
- Create post explains each rejected file (JPG or PNG up to 10 MB, MP4 or MOV up to 50 MB). The profile page rejects avatars over 5 MB and frees the preview image.
- The username "profile" is reserved, since `/api/users/profile` would hide that user's page.
- When a token expires, the app logs out and the login page says the session expired (`utils/session.js`, `api/client.js`, `AuthContext.jsx`).
- The dead `/uploads` route in `app.js` is gone.
- The summary now uses `gemini-3.5-flash-lite` in `services/summarizer.js`. Google retired `gemini-2.5-flash` for new accounts, and it answered every request with a 404.

## Known limits
- Existing accounts saved with a mixed-case email will not match at login, because emails are now lowercased.
- If a post fails validation after its files were uploaded, those files stay on Cloudinary.
- The news sidebar shows fixed sample headlines, and the README says so.
