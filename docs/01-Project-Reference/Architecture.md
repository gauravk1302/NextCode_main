---
tags:
  - nextcode
  - architecture
  - project-reference
status: owner-approved
project: NextCode V1
based_on: GitHub main branch (code inspection)
reviewed_on: 2026-11-18
---

# NextCode V1 — System Architecture

## Navigation

- [[01-Project-Reference/00-Project-Map|Project Map]]
- [[01-Project-Reference/Backend-Services|Backend Services]]
- [[01-Project-Reference/Frontend|Frontend]]
- [[01-Project-Reference/Folder-Structure|Folder Structure]]
- [[Features]]
- [[LangGraph]]
- [[Firebase]]
- [[Redis]]
- [[MongoDB]]

> [!IMPORTANT] Owner-approved Project Reference
> **Source:** Current code fetched from [`gauravk1302/NextCode_main`](https://github.com/gauravk1302/NextCode_main/tree/main) for this documentation pass. **Verification scope:** GitHub main source code. V1 is under development. Deployment, runtime health, end-to-end behavior, and unpushed local changes remain unverified.
>
> **Reading policy:** This document belongs in `docs/01-Project-Reference/` and contains architecture information only. Do not load `docs/02-Development-History/` unless the owner explicitly requests history or a specific note update.

### Detailed workflows and deployment configuration

- Browser and gateway identity path: [[Authentication-Session-Flow]]
- Agent, editor, and shell data paths: [[AI-Agent-Execution-Flow]], [[File-Management-Flow]], [[Terminal-File-Sync-Flow]]
- Payment and integration paths: [[Payment-Credits-Flow]], [[Service-Communication]]
- Startup and configuration: [[Infrastructure]]
- Browser components are indexed under [[00-Project-Map#Frontend Modules|Frontend Modules]].

## 1. Project purpose and scope

NextCode is an **AI-powered code editor** organized as a React/Vite frontend, one Express API Gateway, and six backend service directories (AI, Auth, File, Project, Payment, and Terminal). A browser-based editor, file explorer, AI chat and terminal are represented by frontend components. The architecture below describes the **implementation visible in source code**, not a claim that every component is currently running.

**Verified technologies:** React, Vite, React Router, Redux, Axios, Monaco Editor, Express, MongoDB via Mongoose, Redis via `ioredis`, Firebase Google authentication, LangChain + LangGraph, OpenRouter (`deepseek/deepseek-chat`), Server-Sent Events (SSE), Socket.IO, xterm.js, `node-pty`, and Razorpay. **Docker:** a `backend/docker-compose.yml` path exists but the fetched file is empty, so no working Compose topology can be inferred from that file.

## 2. Big-picture architecture

```mermaid
flowchart TD
    B["React and Vite browser app"] -->|"Credentialed HTTP and SSE"| G["API Gateway"]
    B -->|"Direct Socket.IO"| T["Terminal Service"]
    G -->|"Session lookup"| R["Redis"]
    G -->|"Auth routes"| A["Auth Service"]
    G -->|"Protected service mounts"| H["Backend HTTP services"]
    A -->|"Verify identity"| F["Firebase Auth"]
    A -->|"Write or refresh sessions"| R
    H --> C["AI and Payment Services"]
    H --> D["Project and File Services"]
    H -->|"Plain HTTP proxy"| T
    C -->|"AI debits and Payment grants"| A
    C -->|"AI file tools"| FS["File Service"]
    T -->|"Fetch tree and synchronize changes"| FS
    T <-->|"Shell, watcher and workspace"| W["Local workspace and PTY"]
```

**How to read this:**
- **Gateway** routes REST traffic to services. It authenticates several routes with a Redis-backed session cookie.
- **Terminal** has a separate direct Socket.IO browser connection in the current frontend; its REST route is also configured at the Gateway.
- **MongoDB:** Auth, Project, File, Payment, and AI each initialize Mongoose using `MONGODB_URI`. Auth stores user records, Project stores projects, File stores file and folder records, and Payment stores payment records. Whether those services share a MongoDB instance or database remains unverified. AI initializes a MongoDB connection. Its graph has no database checkpointer and sends file writes through File Service.
- **Redis** currently supplies session lookups/storage; it is not demonstrated to be a general-purpose cache for all services.

**Source files:** [Gateway](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js) · [Frontend Axios](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/utils/axios.js) · [Terminal component](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Terminal.jsx) · [Backend Redis](https://github.com/gauravk1302/NextCode_main/blob/main/backend/shared/redis/redis.js).

## 3. Backend boundaries and responsibilities

| Component | Verified responsibility | Main code |
|---|---|---|
| API Gateway | CORS, cookies, session protection, HTTP reverse proxy | `backend/gateway/index.js`, `middleware/protect.js` |
| Auth | Firebase ID token verification, user creation/lookups, session cookie, Redis sessions, credit updates | `backend/services/auth/` |
| Project | Create, list, get, star and delete projects | `backend/services/project/` |
| File | Folder/file records, read/update/delete, hierarchical project tree | `backend/services/file/` |
| AI | Stream AI requests, deduct credits, invoke LangGraph and file tools | `backend/services/ai/` |
| Payment | Create Razorpay orders, verify signature, update credit balance via Auth | `backend/services/payment/` |
| Terminal | Browser terminal over Socket.IO, PTY shell, workspace and File service synchronization | `backend/services/terminal/` |

### Gateway route map

The Gateway is mounted with the following prefix routes:

| External HTTP path | Gateway treatment | Service |
|---|---|---|
| `/api/auth/*` | Proxied without `protect` | Auth |
| `/api/me` | `protect`, handled by Gateway | Gateway controller |
| `/api/project/*` | `protect`; proxy injects `x-user-id` | Project |
| `/api/file/*` | `protect`; proxy injects `x-user-id` | File |
| `/api/ai/*` | `protect`; proxy injects `x-user-id` | AI |
| `/api/payment/*` | `protect`; proxy injects `x-user-id` | Payment |
| `/api/terminal/*` | `protect`; standard proxy (not `proxyWithHeader`) | Terminal REST |

The route **prefixes above** are read directly from Gateway source; the effective upstream path rewriting depends on the `express-http-proxy` mount behavior/configuration. Do not interpret the table as evidence that every endpoint has passed an end-to-end test.

**Environment names seen in Gateway source:** `PORT`, `FRONTEND_URL`, `AUTH_SERVICE`, `PROJECT_SERVICE`, `FILE_SERVICE`, `AI_SERVICE`, `PAYMENT_SERVICE`, `TERMINAL_SERVICE`. No real values or secrets have been copied here.

**Source:** [Gateway index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js) · [proxyWithHeader.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/utils/proxyWithHeader.js).

## 4. Frontend composition and navigation

### Browser routes

```mermaid
flowchart TD
    ROUTER["React Router + Redux Provider"] --> LOGIN["/login: Login"]
    ROUTER --> DASH["/: Dashboard (protected)"]
    ROUTER --> EDIT["/project/:id: ProjectPage (protected)"]
    ROUTER --> PLANS["/plans: Plans (protected)"]
    LOGIN --> GOOGLE["Firebase Google popup sign-in"]
    EDIT --> EXP["Explorer"]
    EDIT --> MON["Monaco Editor"]
    EDIT --> CHAT["AI Chat"]
    EDIT --> TERM["Terminal / BottomPanel"]
    EDIT --> PREV["Preview"]
```

| Frontend area | Main path | Role |
|---|---|---|
| Router and auth check | `frontend/src/App.jsx` | Routes; invokes `/api/me` on app startup |
| Project workspace | `frontend/src/pages/ProjectPage.jsx` | Coordinates editor, explorer, AI chat, preview, terminal |
| Editor | `frontend/src/components/Editor.jsx` | Monaco text editing; calls File API for updates |
| Explorer | `frontend/src/components/Explorer.jsx` | Project tree UI |
| AI Chat | `frontend/src/components/AiChat.jsx` | Calls SSE chat and displays events |
| Terminal | `frontend/src/components/Terminal.jsx` | xterm.js and Socket.IO |
| Axios | `frontend/src/utils/axios.js` | `VITE_SERVER_URL`, `withCredentials: true` |

**Sources:** [App.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/App.jsx) · [ProjectPage.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx) · [Editor.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Editor.jsx).

## 5. User login and session validation

```mermaid
sequenceDiagram
    participant B as Browser
    participant F as Firebase
    participant G as Gateway
    participant A as Auth Service
    participant S as MongoDB and Redis
    B->>F: Google sign-in popup
    F-->>B: Firebase ID token
    B->>G: POST /api/auth/login
    G->>A: Forward login
    A->>F: Verify ID token
    A->>S: Find or create user in MongoDB
    A->>S: Store session in Redis
    A-->>G: User and session cookie
    G-->>B: Login response
    B->>G: GET /api/me with session cookie
    G->>S: Read Redis session
    G-->>B: Cached session user or error
```

**Facts from code:**
1. Frontend sends a Firebase ID token to `/api/auth/login`.
2. Auth service verifies the token using Firebase Admin, creates/finds a `User` model, then writes session keys in Redis with a 7-day expiry.
3. A `session` cookie is set with `httpOnly: true`, `secure: true`, `sameSite: "none"`.
4. Gateway `protect` reads `req.cookies.session`, queries `session-<id>` in Redis and populates `req.user`.
5. Gateway `proxyWithHeader` passes `req.user.userId` as `x-user-id` to protected downstream services.

**Review note:** Secure/SameSite cookie behavior depends on environment, origin, HTTPS and browser settings; local login success is **not** proven by reading the code.

**Sources:** [Login.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Login.jsx) · [auth.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js) · [protect.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/middleware/protect.js).

## 6. AI coding assistant: request, credits and streaming

```mermaid
flowchart TD
    U["User sends AI prompt in AiChat"] --> C["frontend/features/ai.js"]
    C -->|"POST /api/ai/chat/stream"| G["Gateway session check"]
    G --> AI["AI Controller"]
    AI --> V{"projectId, message and userId present?"}
    V -->|"No"| ERR["Return HTTP error"]
    V -->|"Yes"| CREDIT["Deduct credits via Auth service"]
    CREDIT --> OK{"Credits available?"}
    OK -->|"No"| E402["HTTP 402 / 503 error"]
    OK -->|"Yes"| SSE["Open SSE response"]
    SSE --> GRAPH["LangGraph agent"]
    GRAPH --> MODEL["OpenRouter LLM: DeepSeek chat"]
    MODEL --> TOOLS{"Tool calls?"}
    TOOLS -->|"Yes"| FTOOLS["File tools via File service"]
    FTOOLS --> GRAPH
    TOOLS -->|"No"| OUT["SSE response, end or error"]
    OUT --> UI["AI chat shows events"]
```

### AI streaming sequence

```mermaid
sequenceDiagram
    participant B as Browser
    participant G as Gateway
    participant A as AI Service
    participant C as Auth Service
    participant F as File Service
    B->>G: POST /api/ai/chat/stream
    G->>A: Forward with session-derived user ID
    A->>C: Deduct credits
    alt Deduction fails
        A-->>B: HTTP error before SSE
    else Deduction succeeds
        A-->>B: Open SSE through gateway
        loop While the model requests file tools
            Note over A: LangGraph invokes the OpenRouter model
            A->>F: Read tree or read, create, or update files
            F-->>A: Tool result
            A-->>B: Tool or file operation event
        end
        A-->>B: Assistant message and completion
    end
```

**Verified implementation details:**
- `frontend/src/features/ai.js` uses `fetch` with `credentials: "include"` and parses `text/event-stream` events.
- `backend/services/ai/routes/ai.routes.js` maps `POST /chat/stream` to `chatWithAIStream`.
- The controller checks `projectId`, `message` and `x-user-id`; deducts credits **before** sending SSE response headers; and streams LangGraph updates.
- The actual `requiredCredits` assignment is **10** in inspected code; a `CREDIT_COST` classification map also exists but is **not used for that amount in the current path**.
- `graph.js` constructs a `StateGraph` with `agent` and `tools` nodes; loops through tool calls; `llm.js` uses `@langchain/openrouter` with model `deepseek/deepseek-chat`.
- `file.tool.js` creates file/tree tools using the internal File service HTTP helpers. **These tools operate on application file records, not automatically on the NextCode developer's local Git repository.**
- Runtime LLM availability, tool success, cost correctness, completion reliability and deployed streaming behavior remain **unverified**.

**Sources:** [ai.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/ai.js) · [ai.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/controllers/ai.controller.js) · [graph.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/graph/graph.js) · [llm.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/llm.js) · [file.tool.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/tools/file.tool.js).

## 7. Project and file management

```mermaid
flowchart LR
    DASH["Dashboard"] -->|"create/list/star/delete"| PROJAPI["/api/project"]
    PROJAPI --> PROJDB[("Project records")]
    WORK["Explorer + Monaco Editor"] -->|"tree, read, create, update, delete"| FILEAPI["/api/file"]
    FILEAPI --> FILEDB[("File / folder records")]
    FILEDB --> TREE["Build project tree"]
    TREE --> WORK
```

Dashboard first creates a project record through the Project Service, then makes a separate root-folder request to the File Service. The client’s root-folder URL differs from the server route. Explorer loads the project tree and fetches individual file records. Monaco saves changes by file ID. File Service scopes reads and mutations to the owner ID and soft-deletes file or folder records. The Project delete handler removes the owner-scoped project record and contains no File Service cleanup call.

### Verified project endpoints

| Frontend/Gateway route | Service route | Description |
|---|---|---|
| `POST /api/project` | `POST /` | Create project |
| `GET /api/project` | `GET /` | List user projects |
| `GET /api/project/starred` | `GET /starred` | List starred projects |
| `GET /api/project/:id` | `GET /:id` | Read one project |
| `PATCH /api/project/:id/star` | `PATCH /:id/star` | Toggle star |
| `DELETE /api/project/:id` | `DELETE /:id` | Delete project |

### Verified file endpoints

| Frontend/Gateway route | Service route | Description |
|---|---|---|
| `GET /api/file/tree/:projectId` | `GET /tree/:projectId` | Fetch project tree |
| `GET /api/file/:id` | `GET /:id` | Read file |
| `POST /api/file/folder` | `POST /folder` | Add folder |
| `POST /api/file/file` | `POST /file` | Add file |
| `PUT /api/file/:id` | `PUT /:id` | Update name/content |
| `DELETE /api/file/:id` | `DELETE /:id` | Delete file |
| `POST /api/file/root` (frontend helper) | `POST /` (service) | Root folder creation. **Source route mismatch:** the gateway shows no `/root` alias. |

**Model-level detail:** A `File` record includes `owner`, `projectId`, `parentId`, `name`, `type`, `extension`, `language`, `content`, `size`, `isDeleted`; `Project` includes `owner`, `name`, `description`, `starred`, `lastOpenedAt`. This is a **logical model**: the project/file `ref` fields do not alone prove cross-service database-level foreign key enforcement.

**Sources:** [project.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/routes/project.route.js) · [file.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/routes/file.route.js) · [file.js frontend helpers](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/file.js) · [file.model.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/models/file.model.js).

## 8. Terminal and workspace synchronization

```mermaid
sequenceDiagram
    autonumber
    participant FE as React xterm.js
    participant TS as Socket.IO Terminal Service
    participant FS as File Service
    participant DISK as Local Workspace
    participant PTY as node-pty Shell

    FE->>TS: Socket.IO connect (VITE_TERMINAL_URL)
    FE->>TS: terminal:init with projectId, userId and size
    TS->>FS: Fetch project tree
    FS-->>TS: Tree and file contents
    TS->>DISK: Materialize project files
    TS->>PTY: Spawn shell in project workspace
    TS-->>FE: terminal:ready
    FE->>TS: terminal:write / terminal:resize
    TS->>PTY: Forward terminal input
    PTY-->>TS: Shell output
    TS-->>FE: terminal:data
    PTY->>DISK: Commands may change files
    DISK-->>TS: File system watcher event
    TS->>FS: Sync changes (after debounce)
    TS-->>FE: terminal:files-changed
```

**Verified implementation details:**
- Frontend uses xterm.js and connects to `VITE_TERMINAL_URL` through Socket.IO with WebSocket transport.
- The Terminal service receives `terminal:init`, builds a workspace from the File service project tree and spawns a real shell using `node-pty`.
- Terminal service watches filesystem changes and attempts to synchronize them back through File service operations. It includes ignore rules and size/binary handling.
- Current source has terminal default `PORT || 8004`, File service URL fallback `http://localhost:8003`, and a configurable `WORKSPACE_ROOT` — **fallbacks do not prove actual environment values**.
- Terminal Service emits `terminal:files-changed` after its sync path records changes. The frontend terminal can call a tree-refresh callback, but the bottom panel supplies none.
- Authentication and authorization of a directly connected terminal socket deserve explicit review before deployment. The inspected `terminal:init` handler receives a `userId` from the client; do not assume identity validation based on the Gateway REST `protect` middleware.

**Sources:** [Terminal.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Terminal.jsx) · [terminal/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js).

## 9. Payment and credits

```mermaid
flowchart TD
    USER["User selects plan"] --> FE["Frontend /plans"]
    FE --> G["Gateway /api/payment"]
    G --> PAY["Payment service"]
    PAY --> RZ["Create Razorpay order"]
    RZ --> REC["Save Payment record as created"]
    REC --> FE2["Checkout and payment details"]
    FE2 --> VERIFY["POST /api/payment/verify"]
    VERIFY --> SIG{"Signature valid?"}
    SIG -->|"No"| FAIL["Mark payment failed"]
    SIG -->|"Yes"| PAID["Mark paid"]
    PAID --> AUTH["Auth service /credits/add"]
    AUTH --> USERDB["Update user balance/plan"]
    AUTH --> REDIS["Update Redis session"]
```

**Verified:** Payment creates a Razorpay order and stores a `Payment` record; verification checks an HMAC signature; the credited user is updated through the Auth service. The `Payment` model has `status = created | paid | failed`. The AI service independently calls Auth to deduct credits before an AI request proceeds. **Real payment, webhook, failure recovery, or double-credit prevention have not been tested.**

**Sources:** [payment.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/controllers/payment.controller.js) · [updateCredits.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/utils/updateCredits.js) · [auth.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js).

## 10. Data storage — conceptual schema

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER ||--o{ FILE : owns
    USER ||--o{ PAYMENT : makes
    PROJECT ||--o{ FILE : contains
    FILE o|--o{ FILE : parent_of
    USER {
        string firebaseUid
        string email
        number credits
        string plan
    }
    PROJECT {
        ObjectId owner
        string name
        boolean starred
    }
    FILE {
        ObjectId owner
        ObjectId projectId
        ObjectId parentId
        string type
        string content
    }
    PAYMENT {
        ObjectId userId
        string plan
        number credits
        string status
    }
```

**Caution:** This ER diagram expresses **application-level references implied by Mongoose schemas**. It does not prove that the services use one MongoDB database, enforce cross-service foreign keys or make distributed transactions.

## 11. Configuration / environment variable map (names only)

| Area | Environment names referenced in inspected files |
|---|---|
| Frontend REST | `VITE_SERVER_URL` |
| Frontend Socket.IO | `VITE_TERMINAL_URL` |
| Gateway | `PORT`, `FRONTEND_URL`, `AUTH_SERVICE`, `PROJECT_SERVICE`, `FILE_SERVICE`, `AI_SERVICE`, `PAYMENT_SERVICE`, `TERMINAL_SERVICE` |
| Mongo-backed services | `MONGODB_URI`, `PORT` in inspected entrypoints/config |
| Redis helper | `REDIS_URL` (fallback `redis://127.0.0.1:6380`) |
| AI internal calls | `AUTH_SERVICE_URL`, `FILE_SERVICE_URL` |
| Terminal | `PORT`, `FILE_SERVICE_URL`, `WORKSPACE_ROOT`, `SHELL` |
| Payment | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `AUTH_SERVICE_URL` |

> [!WARNING] Never put real `.env` values, passwords, tokens, private URLs with credentials, Firebase service-account secrets or payment signing secrets into Obsidian notes intended for GitHub.

## 12. Review checklist before treating this note as approved

- [ ] Compare diagrams with **current local** branch and unpublished changes.
- [ ] Verify each actual `PORT` / host mapping locally; do not copy guessed port values.
- [ ] Confirm Gateway proxy prefix rewriting and the root-folder creation route.
- [ ] Run a successful login/logout and protected `/api/me` test.
- [ ] Run project list/create, file tree, file edit/save tests.
- [ ] Run AI stream + tool round-trip + credit deduction tests.
- [ ] Run terminal WebSocket, PTY and disk-to-Mongo synchronization tests.
- [ ] Check terminal socket authentication and authorization before any public deployment.
- [ ] Test payment flow only in a safe test/sandbox environment.
- [ ] Decide which architectural facts are appropriate to publish to the repository.
- [x] Owner approved this documentation pass.

## 13. Source index (read-only references)

All paths below are at `gauravk1302/NextCode_main`, `main` branch, as fetched for this draft:

- [Gateway entrypoint](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
- [Gateway session middleware](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/middleware/protect.js)
- [Auth controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js)
- [AI controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/controllers/ai.controller.js)
- [AI graph](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/graph/graph.js)
- [AI model](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/llm.js)
- [File controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/controllers/file.controller.js)
- [Project controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/controllers/project.controller.js)
- [Payment controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/controllers/payment.controller.js)
- [Terminal service](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js)
- [Frontend router](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/App.jsx)
- [Frontend editor](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Editor.jsx)
- [Frontend API streaming helper](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/ai.js)


## 14. Source discrepancies and trust boundaries

| Area | What GitHub main shows | Source |
| --- | --- | --- |
| Logout | The browser requests `GET /api/auth/logout`. The Auth router registers `POST /logout` under the gateway prefix. | [Frontend](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/logout.js) · [Auth router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/routes/auth.route.js) |
| Project root creation | The frontend calls `POST /api/file/root`. File Service registers its root-folder handler at `POST /`. The gateway has no `/root` alias. | [Frontend](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/file.js) · [File router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/routes/file.route.js) |
| AI scope | The controller deducts a fixed 10 credits before SSE. The graph registers five file tools. Its factory does not consume the terminal socket ID and registers no terminal command tool. | [Controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/controllers/ai.controller.js) · [Graph](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/graph/graph.js) · [Tools](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/tools/file.tool.js) |
| Terminal identity and refresh | Direct Socket.IO init receives the project and user IDs from the client without going through gateway session middleware. The reviewed connection code attaches no session identity check. The bottom panel leaves the frontend file-change refresh callback unwired. | [Terminal Service](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js) · [Bottom panel](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/BottomPanel.jsx) |
| Credit routes | The gateway mounts `/api/auth` outside `protect`. Auth's credit mutation routes declare no caller-authentication middleware. | [Gateway](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js) · [Auth router](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/routes/auth.route.js) |
| Payment retry | Payment saves `paid` before calling Auth to add credits. If the Auth call fails, a later verification can take the already-verified branch without retrying credit addition. | [Payment controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/controllers/payment.controller.js) |
| Terminal HTTP execute | The HTTP handler emits a command event to the socket while the server-side command handler waits for an inbound event. The frontend component has no relay for this path. End-to-end execution remains unverified. | [Terminal entry point](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js) · [Terminal UI](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Terminal.jsx) |
| Deployment | `docs/AI_CONTEXT.md` mentions Docker Compose. The tracked `backend/docker-compose.yml` is empty. Deployment configuration and runtime behavior remain unverified. | [Project context](https://github.com/gauravk1302/NextCode_main/blob/main/docs/AI_CONTEXT.md) · [Compose file](https://github.com/gauravk1302/NextCode_main/blob/main/backend/docker-compose.yml) |

---

**Owner approval:** Approved for this documentation pass. **Git commit/push/PR/merge:** None performed. **Development History read or changed:** No.
