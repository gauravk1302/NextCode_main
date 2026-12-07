# API Gateway

> Source review: `gauravk1302/NextCode_main`, branch `main`. This note describes the reviewed source. Deployment, live request behavior, and unpushed local changes were not verified.

## Purpose and Responsibilities

The API Gateway is the HTTP entry point for NextCode’s backend services. It configures credentialed CORS, reads the session cookie, authenticates protected requests against Redis, and forwards service requests to configured upstreams. It also serves the current session user at `/api/me`.

## Related Components

- [[Auth-Service]]
- [[Project-Service]]
- [[File-Service]]
- [[Terminal-Service]]
- [[AI-Service]]
- [[Payment-Service]]
- [[Redis]]

## Source Code

Service root `backend/gateway/`.

| Source file                      | Role                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| `index.js`                       | Starts Express, installs global middleware, registers local handlers, and mounts service proxies. |
| `middleware/protect.js`          | Reads the `session` cookie, retrieves and parses the Redis session, and sets `req.user`.          |
| `controllers/user.controller.js` | Returns `req.user` as JSON for `/api/me`.                                                         |
| `utils/proxyWithHeader.js`       | Builds an HTTP proxy that sets `x-user-id` from `req.user.userId`.                                |
| `package.json`                   | Declares the ES-module setup and Gateway dependencies.                                            |
| `backend/shared/redis/redis.js`  | Exports the shared ioredis client used by the gateway and Auth Service.                           |

The current-user handler uses the Redis session record as its data source. The reviewed gateway handlers contain no database model.

## Technology and Configuration

The gateway uses Node.js ES modules, Express 5, `express-http-proxy`, `cors`, `cookie-parser`, `morgan` in `dev` mode, and `dotenv`. Session lookup uses ioredis through the shared Redis module.

| Environment variable | Used for |
| --- | --- |
| `PORT` | Gateway listener. |
| `FRONTEND_URL` | Allowed CORS origin. CORS enables credentials. |
| `AUTH_SERVICE` | Authentication Service proxy target. |
| `PROJECT_SERVICE` | Project Service proxy target. |
| `FILE_SERVICE` | File Service proxy target. |
| `TERMINAL_SERVICE` | Terminal Service proxy target. |
| `AI_SERVICE` | AI Service proxy target. |
| `PAYMENT_SERVICE` | Payment Service proxy target. |
| `REDIS_URL` | Redis connection consumed by the shared client. |

## Architecture

```mermaid
flowchart TD
    Client["HTTP client"] --> Gateway["API Gateway"]
    Gateway -->|"Unprotected prefix"| Auth["Auth Service"]
    Gateway -->|"Protected prefixes"| Protect["Session middleware"]
    Auth -->|"Writes session records"| Redis["Shared Redis"]
    Protect -->|"Reads session record"| Redis
    Protect -->|"Current-user route"| Me["User controller"]
    Protect -->|"Plain HTTP proxy"| Terminal["Terminal Service"]
    Protect -->|"Sets x-user-id"| Proxy["Header-decorating proxy"]
    Proxy --> Workspace["Project and File Services"]
    Proxy --> Other["AI and Payment Services"]
```

## HTTP Routes

| Gateway path | Gateway method declaration | Authentication | Handling |
| --- | --- | --- | --- |
| `/` | `GET` | No `protect` middleware | Returns `200` JSON with `message` set to `"Hello from gateway"`. |
| `/api/me` | `app.use` prefix mount | `protect` | Returns `200` JSON containing the Redis session user object. |
| `/api/auth` | `app.use` prefix mount | No `protect` middleware | Proxies to Auth Service. |
| `/api/project` | `app.use` prefix mount | `protect` | Proxies to Project Service with `x-user-id`. |
| `/api/file` | `app.use` prefix mount | `protect` | Proxies to File Service with `x-user-id`. |
| `/api/terminal` | `app.use` prefix mount | `protect` | Proxies to Terminal Service through the plain HTTP proxy. |
| `/api/ai` | `app.use` prefix mount | `protect` | Proxies to AI Service with `x-user-id`. |
| `/api/payment` | `app.use` prefix mount | `protect` | Proxies to Payment Service with `x-user-id`. |

Proxy mounts have no per-method filter in the gateway. The application routes below pair each gateway prefix with the HTTP methods declared by the corresponding upstream. These mappings are based on the Express mounts and upstream routers. Live forwarding was not tested.

| Gateway prefix | Upstream HTTP routes, relative to the prefix |
| --- | --- |
| `/api/auth` | `POST /login`, `POST /logout`, `POST /credits/deduct`, `POST /credits/add` |
| `/api/project` | `GET /`, `POST /`, `GET /starred`, `GET /:id`, `PATCH /:id/star`, `DELETE /:id` |
| `/api/file` | `POST /`, `GET /tree/:projectId`, `GET /:id`, `POST /folder`, `POST /file`, `PUT /:id`, `DELETE /:id` |
| `/api/terminal` | `POST /execute`, `GET /health` |
| `/api/ai` | `POST /chat/stream` |
| `/api/payment` | `POST /create-order`, `POST /verify` |

Auth, File, Terminal, AI, and Payment also declare `GET /` greeting handlers. Project Service declares its project-list `GET /` in the mounted router before a later greeting handler at the same path.

## Request Flow

```mermaid
flowchart TD
    Request["Incoming HTTP request"] --> Middleware["CORS, logging, cookie parser"]
    Middleware --> Match{"Which gateway path?"}
    Match -->|"GET /"| Greeting["Return greeting JSON"]
    Match -->|"/api/auth"| Auth["Proxy to Auth"]
    Match -->|"Protected mount"| Cookie{"Session cookie present?"}
    Cookie -->|"No"| Missing["400 Unauthorized"]
    Cookie -->|"Yes"| Lookup["Read and parse Redis session"]
    Lookup -->|"No record"| Expired["400 Session expired"]
    Lookup -->|"Lookup or parse error"| Error["500 Protect error"]
    Lookup -->|"Valid record"| User["Set req.user"]
    User -->|"/api/me"| Current["Return session user JSON"]
    User -->|"/api/terminal"| Terminal["Use plain proxy"]
    User -->|"Project, File, AI, or Payment"| Proxy["Set x-user-id and proxy"]
```

## Authentication and Authorization

Auth Service creates the Redis session and issues the `session` cookie. On a protected request, the gateway reads `session-<sessionId>`, parses the JSON, and assigns it to `req.user`. The cached object contains `userId`, `name`, `email`, `avatar`, and `credits` as written by Auth Service.

Missing cookies and missing session records both return HTTP `400`, with different messages. Redis or JSON parsing errors return `500`. The current-user controller returns the cached payload with `200` and has a `500` catch path. Proxied requests are handled by the upstream after the gateway checks applicable to that prefix.

`proxyWithHeader` supplies `x-user-id` for Project, File, AI, and Payment. The terminal prefix uses `protect` followed by a plain proxy. Gateway session validation performs no role or resource-ownership checks.

## Known Implementation Limitations

- `/api/auth` bypasses `protect` for the entire prefix. The reviewed Auth router also attaches no authentication middleware to its credit mutation routes.
- `/api/me` is an `app.use` prefix handler, so the gateway declares no GET-only or exact-path constraint for it.
- `protect` includes the caught error in its `500` response message.
- The gateway starts an Express HTTP listener and declares no WebSocket upgrade handler. The terminal HTTP mount establishes the intended HTTP proxy path. Socket.IO connectivity through this gateway was not verified.

## GitHub Source References

- [Gateway entry point](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
- [Gateway dependencies](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/package.json)
- [Session middleware](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/middleware/protect.js)
- [Current-user controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/controllers/user.controller.js)
- [Header-decorating proxy](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/utils/proxyWithHeader.js)
- [Shared Redis client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/shared/redis/redis.js)
- [Auth router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/routes/auth.route.js)
- [Project router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/routes/project.route.js)
- [File router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/routes/file.route.js)
- [Terminal HTTP and Socket.IO implementation](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js)
- [AI router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/routes/ai.routes.js)
- [Payment router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/routes/payment.route.js)


## Start the Gateway with Docker Compose

From the NextCode project root, start the existing Redis container and the Gateway:

```powershell
docker start nextcode-redis
docker compose -f .\backend\compose.gateway.yml up -d gateway
```

Both containers use the external Docker network `nextcode-net`. Compose sets the Gateway's `REDIS_URL` to `redis://nextcode-redis:6379`. A Redis `PING` sent from inside the Gateway container returned `+PONG`.

### Gateway Compose file

`backend/compose.gateway.yml`

```yaml
services:
  gateway:
    image: nextcode-gateway
    env_file: ./gateway/.env
    environment:
      REDIS_URL: redis://nextcode-redis:6379
    ports:
      - "8000:8000"
    networks:
      - nextcode
networks:
  nextcode:
    external: true
    name: nextcode-net
```

The `networks` entry under `gateway` attaches the container to `nextcode`. The top-level `networks` section maps that name to the existing Docker network `nextcode-net`.
