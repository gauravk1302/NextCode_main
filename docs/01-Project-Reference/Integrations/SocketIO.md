# Socket.IO

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Connections and dependencies

`frontend/src/components/Terminal.jsx` creates a `socket.io-client` connection using `VITE_TERMINAL_URL`, `transports: ["websocket"]`, and `withCredentials: true`. `backend/services/terminal/index.js` attaches a Socket.IO server to its HTTP server. It enables credentialed CORS with a reflected origin and keeps initialized terminal sessions by socket ID.

| Direction | Events in the terminal path |
| --- | --- |
| Browser → server | `terminal:init`, `terminal:write`, `terminal:resize`. The server additionally registers an inbound `terminal:run-command` handler. |
| Server → browser | `terminal:ready`, `terminal:data`, `terminal:files-changed`, and `terminal:command-result` on the command path. The browser also declares a `terminal:clear` listener. |

```mermaid
flowchart TD
    UI["xterm UI"] -->|"WebSocket transport"| Socket["Socket.IO server"]
    Socket <-->|"Keystrokes and output"| PTY["PTY session"]
    Socket -->|"File change notification"| UI
    Socket -->|"Synchronize over HTTP"| File["File Service"]
```

## Trust and limits

The direct browser socket is separate from the REST gateway. `terminal:init` accepts the client’s project and user IDs. The reviewed Socket.IO server attaches no identity middleware before accepting those fields. Comparing later command IDs to the session fields validates consistency with that initialized session. The HTTP execute path emits a socket event outbound, whereas the PTY command handler listens inbound. The reviewed frontend has no relay for these events. Live WebSocket negotiation, authentication and command round trips remain unverified.

## Related notes

[[Terminal-Service]] · [[Frontend]] · [[File-Service]] · [[API-Gateway]]

## GitHub source

- [frontend/src/components/Terminal.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Terminal.jsx)
- [frontend/src/components/BottomPanel.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/BottomPanel.jsx)
- [backend/services/terminal/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js)
- [backend/services/terminal/package.json](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/package.json)
- [backend/gateway/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
