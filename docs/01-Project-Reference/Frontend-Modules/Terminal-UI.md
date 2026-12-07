# Terminal UI

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Mounting and state

`components/BottomPanel.jsx` uses the route project ID or current Redux project ID and passes `currentProject.owner` as `userId`. It mounts `components/Terminal.jsx` when the Terminal tab is active. Output and Problems are placeholder panels. The terminal effect uses refs for the container, xterm instance, callbacks, and socket. It wires Fit, WebLinks and Search addons, clear and search actions, and connection state.

## Lifecycle and events

After project and user IDs are available, Terminal creates xterm and connects to `VITE_TERMINAL_URL` over Socket.IO with WebSocket transport. On connect it reports the socket ID through `onSocketReady` and emits `terminal:init` with IDs and dimensions. Browser keystrokes emit `terminal:write`. Resize observation fits the viewport and emits `terminal:resize` when connected. `terminal:data` appends output and `terminal:ready` updates the fit/focus behavior. Effect cleanup disposes UI and connection resources.

```mermaid
sequenceDiagram
    participant P as Project page and bottom panel
    participant U as Terminal UI
    participant T as Terminal server
    P->>U: Mount with project and owner IDs
    U->>T: Connect and emit terminal:init
    U-->>P: Report socket ID
    T-->>U: terminal:ready
    U->>T: terminal:write or resize
    T-->>U: terminal:data
```

## Integration limits

The component can call `onFilesChanged` on the server’s notification, but BottomPanel passes no such prop. ProjectPage passes the socket ID to AI chat, whose current backend graph registers no terminal tool. Server-side socket identity is described in [[SocketIO]]. Browser resize, reconnect, and command behavior remain runtime-unverified.

[[Frontend]] · [[Terminal-Service]] · [[AI-Chat]]

## GitHub source

- [frontend/src/components/Terminal.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Terminal.jsx)
- [frontend/src/components/BottomPanel.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/BottomPanel.jsx)
- [frontend/src/pages/ProjectPage.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx)
