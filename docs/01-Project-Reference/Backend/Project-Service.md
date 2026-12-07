# Project Service

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Responsibilities and source

The Express service in `backend/services/project/` owns project metadata and starring. Dashboard calls it through the gateway. The workspace reads a project by ID.

| File | Role |
| --- | --- |
| `index.js` and `config/db.js` | Parse JSON, mount the router at `/`, listen using `PORT`, and connect Mongoose using `MONGODB_URI`. |
| `routes/project.route.js` | Registers six routes and places `/starred` before `/:id`. |
| `controllers/project.controller.js` | Validates identity header presence and performs owner-scoped queries and writes. |
| `models/project.model.js` | Defines required owner and name, description, icon, color, starred flag, last-opened time, and timestamps. Owner is indexed. |

## HTTP API and responses

Paths are service-relative. The gateway mounts them under `/api/project`. Every controller returns `401` for missing `x-user-id` and `500` with the caught error message for exceptions. Responses use a `success` flag.

| Method and path | Action | Successful JSON and other errors |
| --- | --- | --- |
| `POST /` | Insert project for the caller using `name` and optional `description`. | `201` with `project`. |
| `GET /` | Find caller’s projects, newest `updatedAt` first. | `200` with `projects`. |
| `GET /starred` | Same owner filter and ordering, with `starred: true`. | `200` with `projects`. |
| `GET /:id` | Find by ID and owner, update `lastOpenedAt`, then save. | `200` with `project`, or `404`. |
| `PATCH /:id/star` | Find by ID and owner, toggle `starred`, then save. | `200` with `message` and `project`, or `404`. |
| `DELETE /:id` | Hard-delete by ID and owner with `findOneAndDelete`. | `200` with `message` and `projectID`, or `404`. |

The entry point also declares a greeting at `GET /` after the router. The registered list handler handles that same method and path first.

## Authentication and communication

The API Gateway validates the session and forwards `x-user-id`. The Project controller receives that header as its owner identity. The router has no separate session or service-auth middleware. The Project controller makes no File Service call. Dashboard separately requests root-folder creation after the project insert succeeds.

```mermaid
flowchart TD
    Dashboard["Dashboard or project workspace"] --> Gateway["API Gateway"]
    Gateway -->|"Session-derived owner"| Project["Project Service"]
    Project --> DB["MongoDB project records"]
    Dashboard -->|"Separate root request via gateway"| File["File Service"]
```

```mermaid
sequenceDiagram
    participant D as Dashboard
    participant G as Gateway
    participant P as Project Service
    participant M as MongoDB
    participant F as File Service
    D->>G: POST /api/project
    G->>P: Forward with x-user-id
    P->>M: Insert project with owner
    M-->>P: Project record
    P-->>G: 201 with project
    G-->>D: Project ID
    D->>G: POST /api/file/root from frontend
    Note over G,F: File router declares POST / under its service mount
```

## Limitations

Create and root initialization are separate browser calls. The reviewed frontend root URL differs from the registered File Service route. A failed root request does not roll back the created project. Project deletion has no File Service cleanup call. Schema validation errors fall into the generic `500` branch. Runtime ownership tests, ordering, and complete create/open/delete behavior remain unverified.

## Related notes

[[API-Gateway]] · [[File-Service]] · [[Frontend]] · [[MongoDB]]

## GitHub source

- [backend/services/project/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/index.js)
- [backend/services/project/routes/project.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/routes/project.route.js)
- [backend/services/project/controllers/project.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/controllers/project.controller.js)
- [backend/services/project/models/project.model.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/models/project.model.js)
- [frontend/src/pages/Dashboard.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Dashboard.jsx)
- [frontend/src/features/file.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/file.js)
