# Service Communication

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## HTTP routing and session identity

| Caller → target | Transport and identity |
| --- | --- |
| Browser → Gateway | Credentialed Axios through `VITE_SERVER_URL`, or credentialed fetch for AI SSE. Gateway validates the session on protected mounts. |
| Gateway → Auth | Plain HTTP proxy, without session protection on `/api/auth`. |
| Gateway → Project, File, AI, Payment | Protected HTTP proxy with `x-user-id` derived from Redis session data. |
| Gateway → Terminal HTTP | Protected plain proxy, with no identity decorator. |
| Browser → Terminal Socket.IO | Direct WebSocket transport through `VITE_TERMINAL_URL`. Init supplies project and user IDs in the event. |
| AI → Auth | `POST /credits/deduct` via `AUTH_SERVICE_URL`. |
| Payment → Auth | `POST /credits/add` via `AUTH_SERVICE_URL`. |
| AI and Terminal → File | HTTP via `FILE_SERVICE_URL` with `x-user-id`. AI uses request context. Terminal uses socket-initialized context. |

```mermaid
flowchart TD
    Browser["Browser"] --> Gateway["API Gateway"]
    Browser -->|"Socket.IO"| Terminal["Terminal Service"]
    Gateway --> Protected["Protected HTTP routes"]
    Gateway --> Auth["Auth Service"]
    Protected --> AI["AI and Payment"]
    AI -->|"Debit or add credits"| Auth
    Protected --> File["File Service"]
    AI -->|"AI file tools"| File
    Terminal -->|"Workspace sync"| File
```

## Data and deployment boundaries

Auth and Gateway share the Redis session contract. Connection topology depends on runtime configuration. Auth, Project, File, Payment and AI initialize MongoDB independently. Service calls use configured URLs plus their route suffixes. The direct File and credit paths shown contain no independent service authentication gate. Deployment addresses and end-to-end request paths were not exercised.

[[Architecture]] · [[Backend-Services]] · [[API-Gateway]] · [[SocketIO]] · [[MongoDB]] · [[Redis]]

## GitHub source

- [backend/gateway/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
- [backend/gateway/middleware/protect.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/middleware/protect.js)
- [backend/gateway/utils/proxyWithHeader.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/utils/proxyWithHeader.js)
- [backend/services/ai/config/deductCredits.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/deductCredits.js)
- [backend/services/ai/config/fileService.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/fileService.js)
- [backend/services/payment/utils/updateCredits.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/utils/updateCredits.js)
- [backend/services/terminal/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js)
- [frontend/src/utils/axios.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/utils/axios.js)
