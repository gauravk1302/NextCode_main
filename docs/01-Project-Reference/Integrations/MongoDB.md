# MongoDB

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Connection and responsibility

Auth, AI, File, Project, and Payment each import a local `config/db.js` and call `connectDB()` from their listener callback. Each calls `mongoose.connect(process.env.MONGODB_URI)`. The source establishes per-service connections. Database names, whether services share a database, and deployed credentials are unverified.

| Service | Observed data use |
| --- | --- |
| [[Auth-Service]] | Reads and creates users, conditionally decrements credit balances, and saves plan and balance changes. |
| [[File-Service]] | Stores project files and folders, queries active records, updates content or metadata, and soft-deletes a subtree. |
| [[Project-Service]] | Creates and lists projects, saves stars and last-opened time, and hard-deletes owner-scoped project records. |
| [[Payment-Service]] | Stores provider order IDs, caller, amount, plan and credits. Saves paid or failed status before returning. |
| [[AI-Service]] | Initializes a connection. The reviewed graph uses File Service HTTP tools and supplies no MongoDB checkpointer. |

```mermaid
flowchart TD
    Services["Auth, File, Project and Payment"] -->|"Mongoose models"| Store["MongoDB connections"]
    AI["AI listener"] -->|"Startup connection"| Store
    AI -->|"File tool HTTP"| File["File Service"]
    File --> Store
```

## Failure and integrity boundaries

Auth and AI log connection failures and exit with status 1. File, Project, and Payment log caught connection failures without an explicit process exit. The listener callbacks show no separate readiness gate. Mongoose schema refs are application-level relationships. Project delete has no file cascade in code, and payment status and Auth credits are written independently in separate requests. Runtime connectivity, indexes on the deployed database, and recovery were not tested.

## Related notes

[[Architecture]] · [[Backend-Services]] · [[Redis]] · [[LangGraph]]

## GitHub source

- [backend/services/auth/config/db.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/config/db.js)
- [backend/services/file/config/db.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/config/db.js)
- [backend/services/project/config/db.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/config/db.js)
- [backend/services/payment/config/db.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/config/db.js)
- [backend/services/ai/config/db.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/db.js)
- [backend/services/ai/graph/graph.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/graph/graph.js)
