# Authentication and Session Flow

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Request path

1. `frontend/src/pages/Login.jsx` opens Google sign-in and posts the Firebase ID token to `POST /api/auth/login`. Gateway forwards Auth requests without its session middleware.
2. Auth uses Firebase Admin to verify the token and looks up the user by Firebase UID, then creates a record when missing. It writes a UUID lookup and session payload into Redis, each with a seven-day TTL.
3. Auth issues a `session` cookie configured with `httpOnly`, `secure`, and `sameSite: "none"`. The frontend stores the returned user. On later app loads it calls `GET /api/me` through credentialed Axios.
4. Gateway `protect` reads `session-<sessionId>`. Missing and expired sessions return `400` with distinct messages. Exceptions return `500`. Valid sessions become `req.user`. The gateway returns that object locally for `/api/me` or forwards its user ID on decorated proxies.
5. The Auth logout handler deletes the Redis session payload and clears the cookie. Dashboard sends GET, while Auth declares POST. The reverse-session key remains until expiry or replacement.

```mermaid
sequenceDiagram
    participant B as Browser
    participant G as Gateway
    participant A as Auth Service
    participant F as Firebase
    participant R as Redis
    B->>F: Google sign-in
    F-->>B: ID token
    B->>G: POST login
    G->>A: Forward login
    A->>F: Verify token
    Note over A: Load or create MongoDB user
    A->>R: Write session records
    A-->>B: Return user and session cookie via gateway
    B->>G: GET current user with cookie
    G->>R: Read session payload
    G-->>B: Session user or error
```

## Verification boundary

The reviewed browser and Auth logout paths differ. Secure cookie behavior, origin handling, expired-session behavior and deployment routing were not tested.

[[Authentication-Routing]] · [[Auth-Service]] · [[Firebase]] · [[Redis]] · [[API-Gateway]]

## GitHub source

- [frontend/src/pages/Login.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Login.jsx)
- [frontend/src/features/logout.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/logout.js)
- [backend/services/auth/controllers/auth.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js)
- [backend/services/auth/routes/auth.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/routes/auth.route.js)
- [backend/gateway/middleware/protect.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/middleware/protect.js)
- [backend/gateway/utils/proxyWithHeader.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/utils/proxyWithHeader.js)
