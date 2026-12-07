# Terminal File Sync Flow

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Initial hydration

Browser terminal connects to Socket.IO and sends `terminal:init`. Terminal requests `GET /tree/:projectId` from File Service with `x-user-id`, creates the project workspace, writes returned text files, and flattens a lone root folder. It starts a PTY in that workspace and tracks known records by relative path. The source has a narrow HTML path fix after materialization.

## Disk changes and reconciliation

The watcher debounces events for one second. The flush compares scanned disk paths to the session baseline. It creates parent folders before children using File API POST calls, sends file content updates with PUT, and uses DELETE for removed entries. A duplicate response can trigger a fresh tree/baseline read. Flushes are serialized per session. The watcher excludes configured ignored paths, and text reads skip large files and buffers containing NUL bytes.

The socket command handler first flushes pending changes, refreshes the workspace from File Service, and can prune paths removed by the editor before running the command. Disconnect attempts a final flush before killing the PTY. The browser’s `terminal:files-changed` listener has no refresh callback from BottomPanel.

```mermaid
sequenceDiagram
    participant B as Browser terminal
    participant T as Terminal Service
    participant F as File Service
    participant D as Local workspace
    B->>T: terminal:init
    T->>F: Fetch project tree
    F-->>T: Tree and content
    T->>D: Materialize workspace and start PTY
    D-->>T: Watch event
    T->>T: Debounce and calculate diff
    T->>F: Apply supported file changes
    F-->>T: Mutation results
    T-->>B: terminal:files-changed when changes are recorded
```

## Verification boundary

Socket-supplied project and user IDs drive the File Service request. Watcher platform support, disk isolation, concurrent sessions, and reconciliation failures were not exercised.

[[Terminal-Service]] · [[File-Service]] · [[Terminal-UI]] · [[SocketIO]] · [[File-Management-Flow]]

## GitHub source

- [backend/services/terminal/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js)
- [backend/services/file/controllers/file.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/controllers/file.controller.js)
- [frontend/src/components/Terminal.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Terminal.jsx)
- [frontend/src/components/BottomPanel.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/BottomPanel.jsx)
