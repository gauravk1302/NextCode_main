# File Management Flow

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Project bootstrap and read paths

Dashboard creates a project record through Project Service, then tries to create a root folder by sending `POST /api/file/root` with the returned project ID and name. File Service declares the handler at service-relative `POST /`. The mismatch is visible on GitHub main. The project may therefore already exist when the frontend catches an error before its normal refresh.

ProjectPage loads `GET /api/file/tree/:projectId`. File Service queries active owner/project records and constructs the nested tree from parent IDs. Selecting a file fetches its current record by ID before opening the Monaco tab.

## Mutations

Explorer posts folder or file records with the selected parent ID. Monaco saves text with `PUT /api/file/:id` and updates tab state. Explorer uses the same method with a name for rename. File Service checks active owner records and name collisions on update. Delete walks the active descendant IDs for the caller and soft-deletes them in a batch. Browser Explorer refresh and AI file-event refresh reload the tree independently of Monaco save.

```mermaid
sequenceDiagram
    participant U as Explorer or Monaco
    participant G as Gateway
    participant F as File Service
    participant M as MongoDB
    U->>G: Tree, file read, or mutation
    G->>F: Forward with session-derived user ID
    F->>M: Read or persist file records
    M-->>F: Result
    F-->>G: JSON result or error
    G-->>U: Return file, tree, or operation status
    Note over U: Explorer refreshes the tree and Monaco updates its saved tab
```

## Other callers and verification

AI and Terminal use direct File Service HTTP helpers with the user identity header. Runtime browser saves, direct caller permissions, malformed trees and concurrent writes were not exercised.

[[File-Service]] · [[Project-Service]] · [[File-Explorer]] · [[Monaco-Editor]] · [[AI-Chat]]

## GitHub source

- [frontend/src/pages/Dashboard.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Dashboard.jsx)
- [frontend/src/features/file.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/file.js)
- [frontend/src/pages/ProjectPage.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx)
- [frontend/src/components/Editor.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Editor.jsx)
- [backend/services/file/routes/file.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/routes/file.route.js)
- [backend/services/file/controllers/file.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/controllers/file.controller.js)
- [backend/services/file/utils/tree.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/utils/tree.js)
