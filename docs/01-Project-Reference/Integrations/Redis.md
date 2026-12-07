# Redis

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Client and responsibility

`backend/shared/redis/redis.js` constructs an ioredis client from `REDIS_URL` with a local fallback. It logs connect, ready, and error events. [[API-Gateway]] and [[Auth-Service]] import this helper in their own processes. Redis provides session storage and lookup for the observed code paths.

## Session data and flows

| Key pattern | Writer and reader |
| --- | --- |
| `user-session-<userId>` | Login stores the current UUID. Auth credit handlers look it up before refreshing the session payload. |
| `session-<sessionId>` | Login stores the cached user payload. Gateway protection reads it, Auth logout deletes it, and credit mutations rewrite it. |

The cached payload includes user ID, name, email, avatar, and credits. Both login keys use a seven-day TTL. The gateway parses the cookie and record, then sets `req.user`. Missing and expired sessions return `400` and lookup or parse exceptions return `500` in the middleware.

```mermaid
sequenceDiagram
    participant A as Auth Service
    participant R as Redis
    participant G as API Gateway
    A->>R: Store UUID lookup and session payload
    G->>R: Lookup cookie UUID
    R-->>G: Cached user or missing session
    A->>R: Refresh payload after credit change
    A->>R: Delete session payload on logout
```

## Consistency and limitations

Credit handlers update MongoDB first, then refresh the Redis payload with a new TTL. They do not check that the reverse lookup returned an ID. Logout deletes the session payload and leaves the reverse lookup to expire or be replaced. A new login replaces the latest-session lookup and leaves prior session UUID records until logout or expiry. Runtime Redis topology, access control, failures, and browser cookie behavior were not tested.

## Related notes

[[MongoDB]] · [[Firebase]] · [[Architecture]]

## GitHub source

- [backend/shared/redis/redis.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/shared/redis/redis.js)
- [backend/gateway/middleware/protect.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/middleware/protect.js)
- [backend/services/auth/controllers/auth.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js)
