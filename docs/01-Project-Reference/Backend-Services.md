# Backend Services

> User-maintained reference; do not assume services are deployed or running.

## Gateway

[[API-Gateway]] handles `GET /`, the protected `/api/me` mount, and downstream HTTP routing. It configures credentialed CORS, parses the session cookie, and reads Redis. The gateway attaches `x-user-id` on protected proxies for Project, File, AI, and Payment. Terminal HTTP uses the protected plain proxy. [Gateway mounts](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)

## AI

[[AI-Service]] serves `POST /chat/stream` under `/api/ai`. It validates request context, calls Auth to deduct credits, invokes [[LangGraph]] and OpenRouter, and streams updates as SSE. Its five file tools call File Service over HTTP. The service also initializes Mongoose at startup. [AI controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/controllers/ai.controller.js) · [Graph factory](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/graph/graph.js)

## Auth

[[Auth-Service]] is mounted under `/api/auth` outside the gateway’s `protect` middleware. It verifies [[Firebase]] ID tokens, stores users and balances in [[MongoDB]], and manages sessions in [[Redis]]. AI calls its credit deduction route and Payment calls its credit addition route. [Auth router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/routes/auth.route.js) · [Auth controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js)

## File

[[File-Service]] is mounted under `/api/file` with session protection and `x-user-id`. It stores file and folder records in MongoDB, builds project trees, reads and updates records, and soft-deletes them. AI and Terminal also call File Service directly. [File router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/routes/file.route.js) · [File controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/controllers/file.controller.js)

## Payment

[[Payment-Service]] is mounted under `/api/payment` with session protection and `x-user-id`. It creates Razorpay orders, verifies signatures, stores payment status in MongoDB, and calls Auth to add credits. [Payment router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/routes/payment.route.js) · [Payment controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/controllers/payment.controller.js)

## Project

[[Project-Service]] is mounted under `/api/project` with session protection and `x-user-id`. It creates, lists, reads, stars, and deletes owner-scoped project records in MongoDB. [Project router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/routes/project.route.js) · [Project controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/controllers/project.controller.js)

## Terminal

[[Terminal-Service]] exposes HTTP through the protected `/api/terminal` mount and receives browser terminal traffic through its own Socket.IO server. It downloads the project tree through File Service, materializes a local workspace, runs a PTY, and sends supported filesystem changes back through File Service. [Terminal entry point](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js)

## Port, route and dependency reference

Gateway, AI, Auth, File, Payment, and Project read `PORT`. Terminal reads `PORT` and has a source fallback of `8004`. The reviewed code does not establish actual deployment host or port assignments.

| Link | Configuration or mechanism |
| --- | --- |
| Browser → gateway | Credentialed HTTP using `VITE_SERVER_URL`. |
| Browser → Terminal | Direct Socket.IO using `VITE_TERMINAL_URL`. |
| Gateway → services | Configured proxy targets. See [[API-Gateway]] for the mount table and environment variable names. |
| AI and Payment → Auth | HTTP using each caller’s `AUTH_SERVICE_URL`. |
| AI and Terminal → File | HTTP using each caller’s `FILE_SERVICE_URL` and an `x-user-id` header. |
| Auth, Project, File, Payment, AI → MongoDB | Mongoose connection using `MONGODB_URI`. |
| Gateway and Auth → Redis | Shared ioredis client using `REDIS_URL`. |

See [[Architecture]] for the request flows and [[Features]] for the verification status and source discrepancies.

## Detailed request paths

- Gateway and direct calls: [[Service-Communication]]
- User identity and balance: [[Authentication-Session-Flow]], [[Payment-Credits-Flow]]
- Workspace data: [[File-Management-Flow]], [[AI-Agent-Execution-Flow]], [[Terminal-File-Sync-Flow]]
- Direct integrations: [[Razorpay]], [[SocketIO]]
- Startup and environment variable names: [[Infrastructure]]
