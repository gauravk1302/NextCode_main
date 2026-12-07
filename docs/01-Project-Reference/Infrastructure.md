# Infrastructure

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Startup and dependencies

The frontend package defines `dev`, `build`, `lint`, and `preview` scripts. Gateway and the six service packages each define `dev` as `nodemon index.js`. Those package scripts describe per-directory development startup.

1. Supply MongoDB and Redis to the processes that use them. MongoDB connection attempts are launched from the listener callback in Auth, AI, File, Project, and Payment. Auth and AI exit on connection failure. File, Project, and Payment log the failure.
2. Start Auth and File before exercising calls that depend on their APIs. Auth initializes Firebase Admin, handles sessions and credits, and needs MongoDB and Redis for those flows. AI, Payment, and Terminal request the relevant Auth and File endpoints through configured URLs.
3. Terminal creates its workspace root before listening and hosts both Express and Socket.IO. Gateway starts its Express listener and routes to the configured service targets. It uses the shared Redis helper for protected requests.
4. Configure the frontend for gateway HTTP and a direct Terminal Socket.IO address. The routes and package scripts establish code paths. Process readiness and an end-to-end startup were not exercised.

## Verified environment variable names

| Name | Read by |
| --- | --- |
| `PORT` | Gateway and backend entry points. Terminal has a source fallback. |
| `FRONTEND_URL` | Gateway CORS origin. |
| `AUTH_SERVICE`, `PROJECT_SERVICE`, `FILE_SERVICE`, `AI_SERVICE`, `PAYMENT_SERVICE`, `TERMINAL_SERVICE` | Gateway upstream targets. |
| `MONGODB_URI` | Auth, AI, File, Project, and Payment connection modules. |
| `REDIS_URL` | Shared ioredis helper used by Gateway and Auth. |
| `AUTH_SERVICE_URL` | AI deduction and Payment credit grant clients. |
| `FILE_SERVICE_URL` | AI File Service helper and Terminal workspace sync. |
| `WORKSPACE_ROOT`, `SHELL` | Terminal workspace directory and PTY shell selection. |
| `VITE_SERVER_URL` | Browser Axios client and AI SSE fetch client. |
| `VITE_TERMINAL_URL` | Browser Terminal Socket.IO client. |
| `VITE_FIREBASE_API_KEY` | Browser Firebase initialization. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Payment SDK, checkout response key identifier, and server-side verification. |

Auth Firebase Admin uses a service-account JSON import. The reviewed AI model configuration instantiates `ChatOpenRouter` and supplies model settings; no explicit credential environment variable is read in that module.

```mermaid
flowchart TD
    Browser["Vite frontend"] --> Gateway["API Gateway"]
    Browser -->|"Socket.IO"| Terminal["Terminal Service"]
    Gateway --> Redis["Redis session store"]
    Gateway --> Services["Backend HTTP services"]
    Services -->|"Auth session writes"| Redis
    Services -->|"Mongoose connection paths"| Mongo["MongoDB"]
    Terminal -->|"HTTP file requests"| Services
```

## Docker and deployment status

GitHub main contains `backend/docker-compose.yml` with zero bytes. `docs/AI_CONTEXT.md` mentions Docker Compose, while the tracked file supplies no deployment topology. Hosts, service port mappings, provider accounts, and TLS configuration remain unverified.

## Related notes

[[Architecture]] · [[Service-Communication]] · [[Backend-Services]] · [[Folder-Structure]] · [[MongoDB]] · [[Redis]] · [[Firebase]] · [[Razorpay]] · [[SocketIO]]

## GitHub source

- [docs/AI_CONTEXT.md](https://github.com/gauravk1302/NextCode_main/blob/main/docs/AI_CONTEXT.md)
- [backend/docker-compose.yml](https://github.com/gauravk1302/NextCode_main/blob/main/backend/docker-compose.yml)
- [frontend/package.json](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/package.json)
- [backend/gateway/package.json](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/package.json)
- [backend/gateway/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
- [backend/shared/redis/redis.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/shared/redis/redis.js)
- [backend/services/auth/config/firebase.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/config/firebase.js)
- [backend/services/ai/config/llm.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/llm.js)
- [backend/services/payment/config/razorpay.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/config/razorpay.js)
- [backend/services/terminal/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js)
