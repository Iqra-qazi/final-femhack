# Sahulat

Sahulat is a bilingual (English/Urdu) service-booking demo for Pakistan. The React app supports customer booking and wallet flows, and an Admin workspace for provider verification and booking review. Its Express API uses MongoDB/Mongoose and JWT authorization, with protected polling for Vercel and Socket.IO for local development.

## Folder layout

```text
frontend/   React + Vite customer and admin web app
server/     Express API, Vercel function, MongoDB models, seed script, uploads
docs/       Architecture documentation
postman/    Postman API collection
```

## Setup

Requirements: Node.js 18+, npm, and MongoDB running locally or a MongoDB Atlas connection string.

### API

```powershell
cd server
npm install
Copy-Item .env.example .env
# Replace placeholder values in server/.env before running.
npm run seed
npm run dev
```

The API listens on `PORT` (the example uses 5000). The seed command creates local demo users and services; use these credentials only in a development database.

### Frontend

In another terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). `VITE_API_URL` is the API origin, such as `http://localhost:5000`; frontend request paths include `/api`.

## Environment variables

| File | Variable | Purpose |
| --- | --- | --- |
| `server/.env` | `PORT` | Express/Socket.IO listening port. |
| `server/.env` | `MONGO_URI` | MongoDB connection string (local or Atlas). |
| `server/.env` | `JWT_SECRET` | Private signing secret; use a random value of at least 32 characters. |
| `server/.env` | `JWT_EXPIRES_IN` | JWT lifetime, for example `1d`. |
| `server/.env` | `ADMIN_INVITE_CODE` | Private code required for Admin registration. |
| `server/.env` | `CLIENT_URL` | Comma-separated CORS origin allowlist. |
| `server/.env` | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional production document storage; all three are required to upload documents on Vercel. |
| `frontend/.env` | `VITE_API_URL` | API origin, without a trailing `/api`. |
| `frontend/.env` | `VITE_REALTIME` | Optional; production defaults to polling, while `socket` selects the local Socket.IO demo in development. |

The committed `.env.example` files contain development examples/placeholders only. Never commit `.env` or use the demo credentials in a deployed environment.

## Seed data (development only)

Run `npm run seed` from `server/` to create the demo accounts and deterministic synthetic services, providers, customers, historical bookings, and payments. All seed data is synthetic and generated in code; no CSV files are used.

All seeded accounts use the development-only password `SahulatDev@2026`.

- Admin (1): `admin@sahulat.local`
- Providers (32): `verified.provider@sahulat.local` and `pending.provider@sahulat.local`, plus 30 synthetic accounts (`<firstName>.101@example.pk` through `<firstName>.130@example.pk`; 26 verified, 3 pending, 1 rejected).
- Customers (42): `customer1@sahulat.local`, `customer2@sahulat.local`, plus 40 synthetic accounts (`<firstName>.201@example.pk` through `<firstName>.240@example.pk`).

These predictable credentials and records are for local development only and must not be used in a deployed environment.

## Features present

- Landing page with English/Urdu copy, RTL layout, responsive navigation, and reduced-motion-aware animations.
- JWT registration/login, role-based protected routes, session restoration, and role-specific redirects.
- Customer dashboard, service/provider selection, booking list/detail, cancellation, and status history.
- Wallet balance, simulated top-up, server-priced booking payments with idempotency, and printable receipts.
- Provider application uploads, verification status, assigned-job search, sequential status updates, and live booking alerts.
- Admin aggregate stats/charts, provider verification/rejection, and read-only booking search/detail with scheduled-date filters.
- Authenticated notification feeds and one shared, ownership-filtered polling stream for live booking, wallet, notification, and Admin updates; local Socket.IO remains available for demos.
- Express validation and role/ownership checks, MongoDB persistence, and local provider document uploads.
- A Postman collection covering the health check and every registered API route.

## Deployment

See [DEPLOY.md](./DEPLOY.md) for the two-project Vercel setup, required environment variable names, Atlas Network Access configuration, polling behavior, and production upload requirements.

## AI tools used

GitHub Copilot was used for AI-assisted implementation and documentation; generated changes were reviewed and checked with available build/syntax validation.

## Known limitations / not done

- Wallet top-ups and the Admin revenue label are simulated; there is no real payment gateway, payout, or accounting integration.
- Local provider documents use disk storage; Vercel document uploads require configured Cloudinary credentials. Production uploads are limited to 1 MB per file to stay within the serverless request-body limit; document delivery is not private.
- The frontend stores the JWT in `localStorage`; an HttpOnly secure-cookie session is not implemented.
- Local Socket.IO events are best-effort and are not queued; deployed clients use protected polling, while notifications remain stored for offline users.
- External bill payments, email/SMS delivery, password recovery, reviews/ratings, and production monitoring are not implemented.
- No automated end-to-end integration test suite is configured; API workflows require MongoDB and can be exercised manually or through Postman.
- Demo seed credentials and development defaults are unsafe for shared or production deployments; rotate/remove them and configure real secrets before deployment.
- MongoDB writes for payment, booking state, and notifications are not a single transaction; failures between writes can require reconciliation.
