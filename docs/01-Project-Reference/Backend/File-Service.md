# File Service

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Responsibilities and source

Express service in `backend/services/file/`. It stores owner-scoped text files and folder records for browser editing, AI file tools, and terminal workspace synchronization.

| File | Role |
| --- | --- |
| `index.js` and `config/db.js` | JSON parsing, route mount at `/`, listener on `PORT`, Mongoose connection using `MONGODB_URI`. |
| `routes/file.route.js` | Binds HTTP methods and paths directly to controller handlers. |
| `controllers/file.controller.js` | Handles creation, lookups, updates, tree construction, and recursive soft deletion. |
| `models/file.model.js` | Mongoose record with `owner`, `projectId`, nullable `parentId`, name, type, extension, language, content, size, `isDeleted`, and timestamps. |
| `utils/tree.js` | Builds nested `children` arrays by indexing records by ID and attaching them to parents. |

## HTTP API

Service-relative paths below mount under `/api/file` at the gateway. Successful JSON includes `success: true` except for the root greeting.

| Method and path | Request and database action | Success and expected errors |
| --- | --- | --- |
| `GET /` | Greeting. | `200` with `message`. |
| `POST /` | `projectId`, `projectName`. Looks up matching root, then inserts a parentless folder. | `201` with `rootFolder`. `400` for missing fields, `409` for matching root. |
| `GET /tree/:projectId` | Finds active records for the project and owner, sorts by type descending then name ascending, and builds the tree. | `200` with `tree`, which can be empty. |
| `GET /:id` | Finds an active record by ID and owner. | `200` with `file`, or `404`. |
| `POST /folder` | `projectId`, `name`, optional `parentId`. Checks for an active sibling name and creates a folder. | `201` with `folder`, `400` for missing required fields, `409` for duplicate. |
| `POST /file` | `projectId`, `name`, optional `parentId`, `language`, and `content`. Checks for a sibling name and creates a text file, computing extension and string length. | `201` with `file`, `409` for duplicate. |
| `PUT /:id` | Optional `name` and `content`. Looks up the active owner-scoped record, checks a changed name for conflicts, updates metadata and saves. | `200` with `file`, `404` for missing record, `409` for conflicting name. |
| `DELETE /:id` | Finds the active owner-scoped target, walks its active owner-scoped descendants and sets `isDeleted` through `updateMany`. | `200` with `success`, or `404`. |

Controller exceptions return `500` with `success: false` and the caught error message. File creation does not explicitly validate name before using it.

## Authentication and dependencies

The gateway checks the Redis-backed session and supplies `x-user-id`. AI and Terminal call the service directly with that header. Controllers use it for ownership filtering or to set the owner. The File router registers no independent authentication middleware. Folder/file duplicate checks and rename conflict checks do not include an owner filter. Create paths do not look up the project or verify the supplied parent belongs to the same owner and project.

```mermaid
flowchart TD
    UI["Explorer and editor"] --> Gateway["API Gateway"]
    Gateway -->|"Session identity header"| File["File Service"]
    AI["AI file tools"] -->|"Internal HTTP"| File
    Terminal["Terminal Service"] -->|"Tree and sync HTTP"| File
    File --> DB["Mongoose file records"]
```

```mermaid
sequenceDiagram
    participant UI as Explorer or editor
    participant GW as Gateway
    participant FS as File Service
    participant DB as MongoDB
    UI->>GW: GET tree or PUT file
    GW->>FS: Forward with x-user-id
    FS->>DB: Query active owner records
    alt Tree read
        DB-->>FS: Flat records
        Note over FS: Attach children by parent ID
    else File update
        FS->>DB: Check changed name and save
    end
    FS-->>GW: Tree, file, or error
    GW-->>UI: JSON response
```

## Limitations

Dashboard calls `POST /api/file/root` but the reviewed File router registers its root creation handler at `POST /` under the gateway prefix. No alias appears in the gateway. An active record with a missing parent is omitted by the tree builder. Root duplicate detection does not exclude soft-deleted records. Name checks and inserts are separate operations, and text size uses JavaScript string length. Browser, direct service calls, and concurrent writes were not exercised.

## Related notes

[[API-Gateway]] · [[Project-Service]] · [[AI-Service]] · [[Terminal-Service]] · [[Frontend]] · [[MongoDB]]

## GitHub source

- [backend/services/file/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/index.js)
- [backend/services/file/routes/file.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/routes/file.route.js)
- [backend/services/file/controllers/file.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/controllers/file.controller.js)
- [backend/services/file/models/file.model.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/models/file.model.js)
- [backend/services/file/utils/tree.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/utils/tree.js)
- [frontend/src/features/file.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/file.js)
- [backend/gateway/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
