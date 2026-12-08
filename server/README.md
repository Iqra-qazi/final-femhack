# Sahulat API foundation

CommonJS Express API with MongoDB/Mongoose models, JWT authentication, role checks, protected realtime polling for Vercel, local Socket.IO events, and seed data.

## Run locally

1. Install MongoDB Community Server and ensure it is running on `127.0.0.1:27017`.
2. From this folder, install dependencies and create your own environment file:

   ```powershell
   npm install
   Copy-Item .env.example .env
   ```

3. Keep the local `MONGO_URI` from the example or replace it with your MongoDB connection string. Replace `JWT_SECRET` with a random value of at least 32 characters and set a private `ADMIN_INVITE_CODE`; `CLIENT_URL` accepts a comma-separated origin allowlist.
4. Start the server and seed development data:

   ```powershell
   npm run dev
   npm run seed
   ```

   `npm start` starts the server without file watching.

To generate a development JWT secret with Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Do not commit your own `.env`.

## Seed data

`npm run seed` creates the existing demo accounts plus deterministic synthetic services, providers, customers, historical bookings, and payments. All seed data is synthetic and generated in code; no CSV files are used.

Run `npm run backfill:provider-profiles` to create pending profiles for existing Provider users who do not yet have one; the command is safe to rerun.

All seeded accounts use the same development-only password: `SahulatDev@2026`.

| Role | Seeded account emails |
| --- | --- |
| Admin | `admin@sahulat.local` |
| Existing providers | `verified.provider@sahulat.local`, `pending.provider@sahulat.local` |
| Existing customers | `customer1@sahulat.local`, `customer2@sahulat.local` |
| Synthetic providers | First-name email pattern such as `ayesha.101@example.pk` through `.130@example.pk` |
| Synthetic customers | First-name email pattern such as `maham.201@example.pk` through `.240@example.pk` |

These predictable credentials and records are for local development only; never use them in a shared or deployed environment.

## Postman-ready endpoints

Base URL: `http://localhost:5000`

### Health

- `GET /api/health` — reports API and MongoDB readiness.

### Authentication

- `POST /api/auth/register` — JSON body: `name`, `email`, `phone` (`03XX-XXXXXXX`), `password` (8+ characters and a number), `role` (`Customer`, `Provider`, or `Admin`), and `inviteCode` only for Admin.
- `POST /api/auth/login` — JSON body: `email`, `password`; returns a JWT and public user object.
- `GET /api/auth/me` — protected; send `Authorization: Bearer <token>`.
- `GET /api/auth/admin-check` — protected RBAC smoke test; requires role `Admin`.

### Providers

- `POST /api/providers/apply` — protected Provider route; multipart fields `category`, `area`, optional `bio`, and up to 3 files under repeated `documents` fields (PDF/JPG/JPEG/PNG, max 5 MB each).
- `GET /api/providers/me` — protected Provider route; returns your own profile and verification status.
- `GET /api/providers?category=Home%20Services&area=Lahore` — protected; lists verified providers with their booking `id`, name, category, area, and a verified flag only.
- `GET /api/admin/overview` — protected Admin route; returns booking counts by status/category/area, account/provider totals, and successful simulated payment total.
- `GET /api/admin/stats` — protected Admin route; returns total/completed/cancelled bookings, simulated revenue, and booking breakdowns by status/category/area.
- `GET /api/admin/bookings?status=Completed&category=Home%20Services&area=DHA&from=2026-01-01&to=2026-12-31&search=SH-2026&page=1&limit=10` — protected Admin route; filtered, paginated booking records, with page size capped at 100. Date filters apply to `scheduledAt`.
- `GET /api/admin/bookings/:id` — protected Admin route; read-only booking detail including customer/provider names and status history.
- `GET /api/admin/providers?status=pending` — protected Admin route; `status` may be `pending`, `verified`, or `rejected`, and may be omitted.
- `GET /api/admin/providers/:id` — protected Admin route; returns the application including document URLs.
- `PATCH /api/admin/providers/:id/verify` — protected Admin route; verifies a pending application.
- `PATCH /api/admin/providers/:id/reject` — protected Admin route; JSON body requires `reason` with at least 5 characters.

### Services

- `GET /api/services?category=Home%20Services` — protected; lists active services, optionally filtered by category.

### Bookings

- `POST /api/bookings` — Customer only; JSON body: `serviceId`, `providerId`, `area`, `address`, `scheduledAt` (future ISO date), and optional `notes`. The server validates an active service and verified matching provider and sets the price from `Service.basePrice`.
- `GET /api/bookings/mine?status=Requested&search=SH-2026&page=1&limit=20` — Customer sees their bookings; Provider sees assigned jobs. Search is an escaped partial tracking-number match; page size is capped at 50.
- `GET /api/bookings/:id` — the booking's Customer, assigned Provider, or Admin; returns populated service and provider name/verified status. Other users receive 404.
- `GET /api/bookings/:id/receipt` — the booking's Customer, assigned Provider, or Admin; returns a receipt only after a successful payment.
- `PATCH /api/bookings/:id/status` — assigned Provider only; JSON body `{"status":"Accepted","note":"Optional note"}`. Allowed steps are Requested → Accepted → On the way → In Progress → Completed.
- `PATCH /api/bookings/:id/cancel` — booking Customer only; allowed only while Requested or Accepted; optional JSON body `{"note":"Optional note"}`.

Booking status history is append-only. The API ignores client-supplied price and history fields; the server sets the initial history entry and only appends later transitions.

### Wallet and payments

- `GET /api/wallet` — Customer only; returns the wallet `balance` and the 10 most recent booking payments.
- `POST /api/wallet/topup` — Customer only; JSON body `{"amount":1000}` where amount is a positive integer up to 50000. This development-only top-up is labelled `simulated`.
- `POST /api/payments/booking/:bookingId` — booking Customer only; requires `Idempotency-Key` header. The server charges the booking price from the wallet; request-body amounts are ignored. Reusing the same key returns the stored result with `Idempotent-Replay: true`; a different key cannot pay an already-paid booking.

Idempotency in three steps: a customer/key pair is stored with a unique database index; retries find that saved payment rather than charging again; a conditional booking update ensures a booking can only become paid once.

### Notifications

- `GET /api/notifications?page=1&limit=20` — the signed-in user's notifications, newest first.
- `GET /api/notifications/unread-count` — unread notification count for the signed-in user.
- `PATCH /api/notifications/read-all` — marks the signed-in user's unread notifications as read.
- `PATCH /api/notifications/:id/read` — marks an owned notification as read.

### Realtime polling

- `GET /api/events?since=2026-01-01T00%3A00%3A00.000Z` — protected; returns at most 100 changed bookings and 100 new notifications visible to the signed-in user, unread count, that user's wallet balance, and server time. Admin responses include `statsChanged: true` when booking, provider-profile, or successful-payment data changed.

Vercel uses this endpoint; the frontend polls every three seconds, pauses while hidden, and backs off to ten seconds on errors. Booking queries are filtered by customer ownership, assigned provider, or Admin role.

### Local Socket.IO events

Socket.IO starts only with local `src/server.js` development. Connect to the API origin with `auth: { token: "<JWT>" }`; unauthenticated sockets are rejected. Each connection joins only its own `user:<id>` room and `role:<role>` room. Clients cannot request room membership. The Vercel function does not attach Socket.IO.

| Event | Room | Payload |
| --- | --- | --- |
| `booking:new` | `user:<providerId>` | `{ bookingId, trackingNumber, serviceName, area, scheduledAt }` |
| `booking:status` | `user:<customerId>` and `user:<providerId>` | `{ bookingId, trackingNumber, status, changedAt }` |
| `notification:new` | `user:<userId>` | The saved Notification fields: `_id`, `user`, `type`, `message`, `bookingId`, `read`, and `createdAt`. |

Notifications are persisted before their socket event is emitted, so offline users can retrieve them through the notification endpoints.

To log in and print received socket events from a terminal:

```powershell
node scripts/socket-test.js <email> <password> [api-base-url]
```

The optional API base URL defaults to `http://localhost:5000`; do not include `/api`.

Multipart example:

```powershell
curl.exe -X POST http://localhost:5000/api/providers/apply `
  -H "Authorization: Bearer <provider-token>" `
  -F "category=Home Services" `
  -F "area=Lahore" `
  -F "bio=Experienced technician" `
  -F "documents=@C:\path\to\cnic.pdf" `
  -F "documents=@C:\path\to\certificate.jpg"
```

Errors use `{ "success": false, "message": "...", "errors": [] }`; `errors` is included for validation failures.

## Files

- `package.json` — CommonJS package metadata, runtime dependencies, and start/dev/seed scripts.
- `package-lock.json` — locks the installed dependency tree for repeatable installs.
- `.env.example` — placeholder configuration for MongoDB, JWT, admin invite, port, and frontend origin.
- `.gitignore` — excludes locally uploaded documents from version control.
- `README.md` — setup instructions, seeded development credentials, endpoints, file explanations, and known limitations.
- `src/config/env.js` — loads and validates the server environment.
- `src/config/db.js` — connects Mongoose to `MONGO_URI` and caches the connection promise for serverless reuse.
- `src/app.js` — configures Express, CORS, static uploads, health/auth/provider/Admin/booking/service/wallet/payment/notification/events routes, and error handling.
- `src/server.js` — local startup only; validates configuration, connects MongoDB, creates the HTTP server, and attaches Socket.IO outside Vercel.
- `api/index.js` — exports the Express app as the Vercel function without listening on a port.
- `vercel.json` — rewrites backend paths to the Vercel function.
- `src/sockets/index.js` — authenticates sockets with the Bearer JWT secret and joins user/role rooms.
- `src/models/User.js` — defines user identity, role, password hash, and integer wallet balance.
- `src/models/ProviderProfile.js` — defines provider category, area, documents, and verification state.
- `src/models/Service.js` — defines service names, categories, integer base prices, and active state.
- `src/models/Booking.js` — defines booking data, status history, payment state, timestamps, and polling indexes.
- `src/models/Notification.js` — defines persisted user notifications.
- `src/models/Payment.js` — defines payment states, paid timestamps, idempotency keys, and unique payment indexes.
- `src/models/Counter.js` — defines named integer counters for atomic booking tracking numbers.
- `src/utils/bookingStatuses.js` — centralizes the allowed booking statuses and forward-only transitions.
- `src/utils/emitter.js` — sends privacy-filtered booking and notification events to their recipient rooms.
- `src/routes/bookingRoutes.js` — protects, authorizes, and validates booking requests and status actions.
- `src/controllers/bookingController.js` — creates numbered bookings and enforces ownership and lifecycle transitions.
- `src/controllers/adminDashboardController.js` — returns Admin aggregate stats and filtered, read-only booking records.
- `src/routes/walletRoutes.js` — protects Customer wallet reads and validates simulated top-ups.
- `src/controllers/walletController.js` — returns wallet balance/recent payments and applies simulated top-ups atomically.
- `src/routes/paymentRoutes.js` — protects and validates idempotent booking payment requests.
- `src/controllers/paymentController.js` — charges booking prices, handles idempotent retries, notifies both parties, and returns authorized receipts.
- `src/routes/notificationRoutes.js` — protects and validates notification listing and read actions.
- `src/controllers/notificationController.js` — lists, counts, and marks the signed-in user's notifications.
- `src/routes/eventsRoutes.js` — protects and validates the polling cursor.
- `src/controllers/eventsController.js` — returns ownership-filtered changes, notifications, unread count, wallet balance, and server time.
- `src/routes/serviceRoutes.js` — protects and validates active service listing.
- `src/controllers/serviceController.js` — returns active services with an optional category filter.
- `src/routes/authRoutes.js` — validates and registers the auth, current-user, and RBAC-check routes.
- `src/controllers/authController.js` — implements account registration, login, and current-user responses.
- `src/routes/providerRoutes.js` — validates and registers provider application and verified-provider listing routes.
- `src/controllers/providerController.js` — applies, reads, and safely lists provider profiles.
- `src/routes/adminRoutes.js` — protects and validates Admin stats, overview, booking, and provider-review routes.
- `src/controllers/adminProviderController.js` — lists, reads, verifies, and rejects provider applications.
- `scripts/socket-test.js` — logs in with argv credentials and prints custom Socket.IO events without printing the token.
- `src/middleware/protect.js` — verifies Bearer JWTs and loads the current user.
- `src/middleware/authorize.js` — restricts requests to the specified exact roles.
- `src/middleware/ownership.js` — provides reusable resource ownership checks.
- `src/middleware/upload.js` — uses local disk storage in development and memory plus Cloudinary in production, with upload validation and cleanup.
- `src/middleware/errorHandler.js` — formats operational, validation, Multer, and server errors consistently.
- `src/middleware/notFound.js` — forwards unmatched routes to the central error handler.
- `src/utils/AppError.js` — represents expected HTTP errors with status and optional validation details.
- `src/utils/asyncHandler.js` — forwards rejected async route handlers to Express error handling.
- `src/utils/createToken.js` — signs JWTs using the configured secret and expiry.
- `src/utils/roles.js` — centralizes the exact supported role names.
- `src/utils/validateRequest.js` — converts express-validator results into standard API errors.
- `src/utils/notify.js` — persists provider verification and rejection notifications.
- `src/seed/run.js` — upserts the development accounts, provider profiles, 17 services, synthetic bookings, and payments.

## Known issues

- Top-ups are simulated wallet credits only; there is no real payment provider or top-up transaction ledger.
- Payment debit, booking update, payment completion, and notification writes are separate MongoDB operations rather than one transaction; the code compensates a failed booking claim with a wallet refund, but a database/process failure between writes may require manual reconciliation.
- Booking changes and notification writes are separate MongoDB operations, so a notification write can fail after a booking change has persisted.
- Local Socket.IO events are best-effort and are not queued or replayed; deployed clients use protected polling, while offline users retrieve stored notifications through the HTTP API.
- Email verification, password reset, rate limiting, and production secret management are not included.
- Local server startup requires MongoDB to be running; `/api/health` reports database readiness.
- Local uploaded documents are served as static files under `/uploads`; the URLs are not access-controlled, so use only test documents until private file delivery is added. Vercel uploads require all `CLOUDINARY_*` variables and are limited to 1 MB per file.
- Upload checks the supplied MIME type and matching extension but does not inspect file signatures; replaced application documents are not automatically removed from storage.
- Provider status updates and notification creation are separate MongoDB writes, so notification persistence failure can occur after a review status has changed.
