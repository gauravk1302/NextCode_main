# Terminal Service

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Responsibility and source layout

`backend/services/terminal/index.js` implements an Express HTTP server with Socket.IO, a `node-pty` shell per initialized socket, and a local project workspace. `package.json` lists the dependencies and launch script. The entry point contains the routes, socket handlers, File Service client, watcher and sync utilities together. Terminal stores session state in an in-memory `Map` keyed by socket ID and uses disk plus File Service over HTTP. The service contains no MongoDB model or direct database connection.

## HTTP routes

The gateway mounts `/api/terminal` with session protection and a plain HTTP proxy. The browser’s terminal connection goes directly to its configured Socket.IO endpoint.

| Method and service path | Request and response |
| --- | --- |
| `GET /` | `200` JSON with `success` and a greeting. |
| `GET /health` | `200` JSON with `success`, `service: "terminal"`, and configured port. This handler performs no File Service or PTY probe. |
| `POST /execute` | Expects `socketId`, `projectId`, `userId`, and `command`. Returns `400` for missing fields or missing initialized session, `404` if socket is disconnected, `403` on project/user mismatch, and `500` for thrown errors. Otherwise returns a correlated result or timeout object. |

The HTTP handler attaches a result listener and emits `terminal:run-command` on the socket. The command handler is registered with `socket.on` on the server. That wiring shows an outbound emit and an inbound handler, while the reviewed browser component has no relay between them. Successful HTTP-triggered command execution was not verified.

## Socket lifecycle and file sync

| Event | Behavior |
| --- | --- |
| Browser → `terminal:init` | Accepts project ID, user ID and dimensions. Replaces an earlier session on the same socket, fetches the file tree, writes the workspace, starts the PTY and watcher, and emits `terminal:ready`. |
| Browser → `terminal:write` and `terminal:resize` | Forwards keystrokes to the current PTY and resizes it. `terminal:data` delivers PTY output or initialization errors. |
| Browser → `terminal:run-command` | Matches requested project/user with the session, flushes disk changes, refreshes the tree and workspace, writes the command to the PTY, then looks for a correlated shell marker. Emits `terminal:command-result` with success and exit code or an error. |
| Server → `terminal:files-changed` | Emitted after a disk flush records supported changes in File Service. |
| `disconnect` | Stops the watcher, attempts a final flush, kills the PTY, and drops session state. |

`getTree()` and `api()` send `x-user-id` to File Service using `FILE_SERVICE_URL`. `syncProject()` writes the tree to disk, flattens a single wrapper folder, and attempts the HTML path fix. `refreshBaseline()` tracks known paths. The watcher debounces changes and `flushChanges()` serializes each session’s flush chain. The disk diff creates folders before children, updates content, and deletes removed nodes through File Service. Ignored directories and files, content containing NUL bytes, and files over 1 MiB are excluded from supported text syncing.

```mermaid
flowchart TD
    Browser["Browser xterm client"] -->|"Socket.IO"| Terminal["Terminal Service"]
    Gateway["Gateway HTTP proxy"] --> Terminal
    Terminal <-->|"Tree and changes"| File["File Service"]
    Terminal <-->|"PTY and watcher"| Disk["Local project workspace"]
```

```mermaid
sequenceDiagram
    participant B as Browser
    participant T as Terminal Service
    participant F as File Service
    participant D as Workspace and PTY
    B->>T: terminal:init
    T->>F: GET project tree
    F-->>T: Tree with content
    T->>D: Write files and start shell
    T-->>B: terminal:ready
    B->>T: terminal:write
    T->>D: Send shell input
    D-->>T: PTY output and filesystem changes
    T-->>B: terminal:data
    T->>F: Synchronize supported disk changes
    T-->>B: terminal:files-changed
```

## Configuration and trust boundaries

Uses `PORT`, `FILE_SERVICE_URL`, `WORKSPACE_ROOT`, and `SHELL`. With no explicit shell setting, source selects PowerShell on Windows and Bash elsewhere. Workspace paths are rooted by project ID, and individual tree item names are checked before writing. Socket initialization uses client-supplied IDs and has no gateway-backed identity check in this source. Execute compares supplied IDs to session fields. It does not derive the user from the gateway. Runtime shell isolation, socket authorization, cross-session filesystem behavior, and end-to-end sync remain unverified.

## Related notes

[[API-Gateway]] · [[File-Service]] · [[Frontend]] · [[Architecture]]

## GitHub source

- [backend/services/terminal/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js)
- [backend/services/terminal/package.json](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/package.json)
- [backend/gateway/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
- [frontend/src/components/Terminal.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Terminal.jsx)
