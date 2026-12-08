# Sahulat architecture

```mermaid
flowchart LR
    Browser[React + Vite frontend]
    API[Express API on Vercel Function]
    LocalAPI[Express API on local HTTP server]
    Polling[Protected GET /api/events polling]
    Socket[Local Socket.IO]
    Mongo[(MongoDB Atlas)]
    LocalFiles[(Local server/uploads directory)]
    Cloudinary[(Cloudinary production documents)]

    Browser -->|Axios REST requests with Bearer JWT| API
    Browser -->|One poller every 3 s; pauses in hidden tabs| Polling
    Polling --> API
    Browser -->|Optional local demo: VITE_REALTIME=socket| Socket
    Socket --> LocalAPI
    API -->|Mongoose via MONGO_URI; local MongoDB also works for development| Mongo
    LocalAPI -->|Multer disk uploads| LocalFiles
    LocalAPI -->|Static /uploads URLs| Browser
    API -->|Multer memory upload then Cloudinary| Cloudinary
    LocalAPI -->|Persist first, then emit| Socket
    Socket -->|Authenticated live events| Browser
```

The frontend uses `VITE_API_URL` as the API origin for REST requests. Production
uses one authenticated polling loop against `GET /api/events?since=<ISO time>`
every three seconds, pausing in hidden tabs and backing off to ten seconds on
request errors. The API filters booking changes by the authenticated user's
role and returns that user's new notifications, unread count, and (for
Customers) wallet balance. An Admin response signals when dashboard statistics
should be refreshed. The polling endpoint limits booking changes and new
notifications to 100 each.

Local development can opt into one authenticated Socket.IO connection with
`VITE_REALTIME=socket`; the Vercel function does not attach or start Socket.IO.
The server validates JWTs for protected HTTP routes and local socket
connections, restricts CORS origins to `CLIENT_URL`, and stores notifications
before emitting socket events. Local document uploads use the server's uploads
directory; production uses Cloudinary when all `CLOUDINARY_*` variables are
configured. `MONGO_URI` may point to MongoDB Atlas or a local MongoDB
development instance; this repository does not provision cloud infrastructure.

## Socket events

After authenticating with a JWT, each socket joins `user:<userId>` and `role:<role>`. Clients cannot request room membership. Events are emitted only after their related database writes complete:

| Event | Room | Payload |
| --- | --- | --- |
| `booking:new` | `user:<providerId>` | `{ bookingId: string, trackingNumber: string, serviceName: string, area: string, scheduledAt: ISO date string }` |
| `booking:status` | `user:<customerId>` and `user:<providerId>` for provider status changes; provider room only for cancellation | `{ bookingId: string, trackingNumber: string, status: string, changedAt: ISO date string }` |
| `notification:new` | `user:<userId>` | `{ _id: string, user: string, type: string, message: string, bookingId: string \| null, read: boolean, createdAt: ISO date string }` |
| `admin:update` | `role:Admin` | `{ type: string, bookingId?: string, trackingNumber?: string }` |
| `wallet:update` | `user:<userId>` | `{ balance: integer }` |

`notification:new` contains only the listed notification fields; the server does not emit credentials, contact details, documents, or other users' personal data. Persisted notifications remain available through REST if the user was offline.
