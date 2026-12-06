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
    API -->|Authenticated room events| Socket
    Socket -.->|Available to socket clients; frontend subscription not yet integrated| Browser
```

The frontend uses `VITE_API_URL` as the API origin and sends `/api/...` requests. The server validates JWTs for protected HTTP routes and Socket.IO connections, and serves uploaded documents from its local uploads directory. `MONGO_URI` may point to MongoDB Atlas or a local MongoDB development instance; this repository does not provision cloud infrastructure.

## Socket events

After authenticating with a JWT, each socket joins `user:<userId>` and `role:<role>`. The current emitters target user rooms:

| Event | Room | Payload |
| --- | --- | --- |
| `booking:new` | `user:<providerId>` | `{ bookingId: string, trackingNumber: string, serviceName: string, area: string, scheduledAt: ISO date string }` |
| `booking:status` | `user:<customerId>` and `user:<providerId>` | `{ bookingId: string, trackingNumber: string, status: string, changedAt: ISO date string }` |
| `notification:new` | `user:<userId>` | `{ _id: string, user: string, type: string, message: string, bookingId: string \| null, read: boolean, createdAt: ISO date string }` |

`notification:new` contains only the listed notification fields; the server does not emit credentials or contact details. The frontend does not currently subscribe to these events.
