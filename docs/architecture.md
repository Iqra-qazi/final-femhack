# Sahulat architecture

```mermaid
flowchart LR
    Browser[React + Vite frontend]
    API[Express API]
    Socket[Socket.IO attached to Node HTTP server]
    Mongo[(MongoDB Atlas)]
    Files[(Local server/uploads directory)]

    Browser -->|Axios REST requests with Bearer JWT| API
    API -->|Mongoose via MONGO_URI; local MongoDB also works for development| Mongo
    API -->|Multer document uploads| Files
    API -->|Static /uploads URLs| Browser
    API -->|Persist first, then emit| Socket
    Socket -->|Authenticated live events| Browser
```

The frontend uses `VITE_API_URL` as the API origin for REST requests and authenticated Socket.IO connections. One authenticated socket is shared for the signed-in session. The server validates JWTs for protected HTTP routes and socket connections, restricts socket origins to `CLIENT_URL` with credentials enabled, and serves uploaded documents from its local uploads directory. When the socket is disconnected, realtime screens refresh from the API every 15 seconds. `MONGO_URI` may point to MongoDB Atlas or a local MongoDB development instance; this repository does not provision cloud infrastructure.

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
