# Vercel deployment

Deploy the backend and frontend as two separate Vercel projects from the same
repository:

1. Create the backend project with **Root Directory** set to `server`.
2. Create the frontend project with **Root Directory** set to `frontend`.
3. Configure the environment variables below in each project and redeploy after
   changing any variable.

## Backend project (`server/`)

Required environment variables:

- `MONGO_URI` — MongoDB Atlas connection string.
- `JWT_SECRET` — a private random secret of at least 32 characters.
- `JWT_EXPIRES_IN` — JWT lifetime, for example `1d`.
- `ADMIN_INVITE_CODE` — a private code used for Admin registration.
- `CLIENT_URL` — the exact deployed frontend origin, such as
  `https://your-frontend.vercel.app` (no trailing slash).

Optional provider document-upload variables:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

All three Cloudinary values are required for production document uploads. If
they are absent, provider document uploads return an explicit “not available in
production” error; local development continues to use disk storage.
Production accepts up to three documents at 1 MB each to stay below the
serverless request-body limit; local uploads allow 5 MB per file.

In MongoDB Atlas, configure **Network Access** to allow `0.0.0.0/0`, and use a
database user with only the permissions the app requires.

## Frontend project (`frontend/`)

- `VITE_API_URL` — backend project origin, for example
  `https://your-api.vercel.app` (do not append `/api`).
- `VITE_REALTIME` — optional; leave unset or set to `polling` in production.
  `socket` selects the local Socket.IO demo only in development builds.

The frontend SPA rewrite serves `index.html` for client-side routes. Production
realtime uses the protected `/api/events` polling endpoint; the Vercel backend
does not start Socket.IO.

## Deployment limitations

- Vercel functions use ephemeral, read-only application filesystems. Production
  uploads therefore require Cloudinary; local uploads remain under
  `server/uploads`.
- Vercel deployment credentials and Cloudinary credentials are not stored in
  this repository. Configure them in the project settings, not in source files.
