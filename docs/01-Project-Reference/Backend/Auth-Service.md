# Authentication Service

> Source review: `gauravk1302/NextCode_main`, branch `main`. This note describes the reviewed source. Deployment, live request behavior, and unpushed local changes were not verified.

## Purpose and Responsibilities

The Authentication Service verifies Firebase ID tokens, looks up or creates NextCode users in MongoDB, and issues Redis-backed sessions through an HTTP cookie. It handles logout and exposes credit deduction and addition operations used by AI Service and Payment Service.

## Related Components

- [[API-Gateway]]
- [[AI-Service]]
- [[Payment-Service]]
- [[Firebase]]
- [[MongoDB]]
- [[Redis]]

## Source Code

Service root `backend/services/auth/`.

| Source file | Role |
| --- | --- |
| `index.js` | Starts Express, installs JSON and cookie parsing, mounts the Auth router at `/`, and calls `connectDB()` from the listener callback. |
| `routes/auth.route.js` | Registers login, logout, credit deduction, and credit addition as POST routes. |
| `controllers/auth.controller.js` | Implements token verification, session lifecycle, and credit mutations. |
| `models/user.model.js` | Defines the Mongoose `User` schema. |
| `config/firebase.js` | Initializes Firebase Admin using a service-account JSON import. |
| `config/db.js` | Connects Mongoose to MongoDB and exits the process if the connection fails. |
| `backend/shared/redis/redis.js` | Exports the shared Redis client for session lookup and storage. |
| `package.json` | Declares the ES-module setup and service dependencies. |

## Technology and Configuration

The implemented flows use Node.js ES modules, Express 5, Firebase Admin Auth, Mongoose and MongoDB, ioredis and Redis, `cookie-parser`, `dotenv`, and Node’s `crypto.randomUUID()`. The reviewed login handler verifies a Firebase ID token and issues a UUID-based session cookie.

| Environment variable | Used for |
| --- | --- |
| `PORT` | Auth Service listener. |
| `MONGODB_URI` | MongoDB connection for Mongoose. |
| `REDIS_URL` | Redis connection consumed by the shared client. |

Firebase Admin reads credentials from the JSON import referenced by `config/firebase.js`. `AUTH_SERVICE_URL` is used by the AI and Payment callers to locate Auth Service.

## Architecture

```mermaid
flowchart TD
    Gateway["API Gateway"] -->|"/api/auth proxy"| Auth["Auth Service"]
    AI["AI Service"] -->|"POST /credits/deduct"| Auth
    Payment["Payment Service"] -->|"POST /credits/add"| Auth
    Auth -->|"Verify ID token"| Firebase["Firebase Admin Auth"]
    Auth -->|"Read or update users"| Mongo["MongoDB"]
    Auth -->|"Write or delete session records"| Redis["Shared Redis"]
    Gateway -->|"Read sessions for protected routes"| Redis
```

## HTTP Routes

Paths are relative to Auth Service. The gateway mounts Auth Service under `/api/auth`.

| Method and path | Input | Success response | Failure paths in the handler |
| --- | --- | --- | --- |
| `GET /` | None | `200` JSON with `message` set to `"Hello from Auth."` | No custom failure branch. |
| `POST /login` | JSON `token`, a Firebase ID token | `200` with the Mongoose user document and a `session` cookie | `500` if token verification or another handler operation throws. |
| `POST /logout` | Reads the `session` cookie if supplied | `200` with `{message}` and a cookie-clear response | `500` on handler error. |
| `POST /credits/deduct` | JSON `userId`, `amount` | `200` with `{success, credits, deducted}` | `401` for missing `userId`, `400` for an invalid amount, `402` when no user matches the update filter, `500` on handler error. |
| `POST /credits/add` | JSON `userId`, `plan`, `credits` | `200` with `{success, credits, plan}` | `404` if user lookup returns no document, `500` on handler error. |

## User Model

`User` requires unique `firebaseUid` and `email` fields and a required `name` field. Email is trimmed and lowercased. The schema also includes `avatar`, `role`, `credits`, `plan`, and timestamps. The role enum is `USER` or `ADMIN`, defaulting to `USER`. Credits default to `300` with a minimum of `0`. The plan enum is `free`, `pro`, or `team`, defaulting to `free`.

## Request Flow

```mermaid
flowchart TD
    Start["POST /login with Firebase ID token"] --> Verify["Verify token with Firebase Admin"]
    Verify -->|"Throws"| Error["500 Login error"]
    Verify -->|"Decoded claims"| Find{"User exists for Firebase UID?"}
    Find -->|"Yes"| Existing["Use existing user"]
    Find -->|"No"| Create["Create user from token claims"]
    Existing --> Session["Generate session UUID"]
    Create --> Session
    Session --> Redis["Write both Redis keys with seven-day TTL"]
    Redis --> Cookie["Set session cookie"]
    Cookie --> Result["200 with user document"]
```

### Login and Logout

1. `login` passes `req.body.token` to Firebase Admin’s `verifyIdToken()`. It finds the user by `firebaseUid`, or creates the user from the decoded UID, name, email, and picture.
2. It generates a session UUID. It stores `user-session-<userId>` pointing to that UUID, and `session-<sessionId>` containing `userId`, `name`, `email`, `avatar`, and `credits`. Each write uses a seven-day Redis TTL.
3. It issues the `session` cookie with `httpOnly`, `secure`, `sameSite: "none"`, and a seven-day maximum age, then returns the user document.
4. `logout` deletes `session-<sessionId>` using the cookie, calls `clearCookie("session")`, and returns a JSON message.

### Credit Deduction and Addition

- **Deduction:** The handler coerces `amount` with `Number()` and requires a positive integer. It uses `findOneAndUpdate` with the user ID, a `credits >= amount` filter, and `$inc` to decrement credits in one MongoDB update. A missing user and insufficient balance both fail the filter and return `402`.
- **Addition:** The handler loads the user by `userId`, adds `credits` to the current balance, assigns `plan`, and saves the document.
- **Session refresh:** After either database mutation, the handler looks up `user-session-<userId>` and rewrites the corresponding `session-<sessionId>` record with the updated balance and a new seven-day TTL. The responses return the updated balance.

## Authentication, Authorization, and Service Calls

Firebase token verification happens in `login`. JSON parsing and cookie parsing are app-wide middleware. The Auth router declares no session check, role check, or service-authentication middleware on the credit routes. The gateway’s `/api/auth` mount proxies that prefix without its session middleware.

AI Service calls `POST /credits/deduct` directly with `userId` and `amount`. Payment Service calls `POST /credits/add` directly with `userId`, `plan`, and `credits`. Both clients send JSON to a base URL configured through `AUTH_SERVICE_URL`. The gateway separately reads the shared Redis session when handling protected routes.

## Known Implementation Limitations

- Credit routes use the caller-supplied `userId`. Their reviewed route, controller, and gateway code contains no caller identity or role check.
- `addCredits` has no handler-level positive-integer validation for `credits` and uses a read-modify-save sequence. Concurrent additions can use the same starting balance.
- Both credit handlers mutate MongoDB before refreshing Redis. If the Redis step throws, the response can be `500` after the database update has succeeded. Neither handler checks that the reverse session lookup returned an ID before writing the session key.
- A new login overwrites `user-session-<userId>` and leaves earlier session records until expiration or logout. Logout deletes the current session record and leaves the reverse lookup key in place until its TTL expires or another login replaces it.
- The login catch path returns `500` for Firebase verification errors as well as other exceptions, and includes the caught error in the response message.

## GitHub Source References

- [Auth entry point](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/index.js)
- [Auth dependencies](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/package.json)
- [Auth router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/routes/auth.route.js)
- [Auth controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js)
- [User model](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/models/user.model.js)
- [Firebase configuration](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/config/firebase.js)
- [MongoDB configuration](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/config/db.js)
- [Shared Redis client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/shared/redis/redis.js)
- [Gateway mounts](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
- [AI credit deduction client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/deductCredits.js)
- [Payment credit addition client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/utils/updateCredits.js)
