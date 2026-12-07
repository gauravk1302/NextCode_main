# Frontend

> Source reviewed on GitHub `gauravk1302/NextCode_main`, branch `main`. Browser behavior, live service connectivity, and unpushed local changes were not verified.

## Overview

The NextCode frontend is a React and Vite application for signing in, managing projects, and working in a browser-based coding workspace. It combines a file explorer, Monaco editor, HTML preview, AI chat, and an xterm-based terminal. React Router controls page access, Redux Toolkit stores user and project state, and panel-specific state stays in React components. Vite loads React and Tailwind CSS through plugins.

## Pages and routes

`frontend/src/main.jsx` mounts `App` inside `BrowserRouter` and the Redux `Provider`. `frontend/src/App.jsx` declares the routes and restores the current session on startup.

| Route | Access | Implementation |
| --- | --- | --- |
| `/login` | `PublicRoute` | `frontend/src/pages/Login.jsx` signs in with Google through Firebase and exchanges the Firebase ID token for a NextCode session. |
| `/` | `ProtectedRoute` | `frontend/src/pages/Dashboard.jsx` lists projects, switches to starred projects, and handles creating, opening, starring, and deleting them. |
| `/project/:id` | `ProtectedRoute` | `frontend/src/pages/ProjectPage.jsx` reads the route ID, loads the file tree and project details, and assembles the coding workspace. |
| `/plans` | `ProtectedRoute` | `frontend/src/components/Plans.jsx` requests a payment order, opens Razorpay Checkout, and submits the payment details for verification. |

Both route guards show a loading state while the initial session check runs. `PublicRoute` redirects an authenticated user to `/`. `ProtectedRoute` redirects a user without session data to `/login`. These guards control browser navigation. The gateway and services enforce their own server-side checks.

### Authentication flow

1. On startup, `App.jsx` calls `getMe()` in `frontend/src/features/me.js`, which sends `GET /api/me`. It stores the returned user through `setUserdata()` or ends the loading state through `setAuthChecked()` on failure.
2. On sign-in, `Login.jsx` uses `signInWithPopup()` with the Google provider from `frontend/src/utils/firebase.js`. It obtains a Firebase ID token and posts it to `/api/auth/login`.
3. Auth Service verifies the token and returns the user and a session cookie. The frontend stores the user in Redux and navigates to `/`. Later HTTP requests include credentials so the gateway can read the session cookie.
4. Dashboard also contains a Google sign-in handler using `frontend/src/features/login.js`. Its logout handler calls `frontend/src/features/logout.js` before clearing Redux user and project state. The current logout method mismatch is recorded below.

```mermaid
sequenceDiagram
    participant U as User
    participant F as React frontend
    participant G as Firebase Auth
    participant A as Gateway and Auth Service
    U->>F: Choose Google sign-in
    F->>G: Open sign-in popup
    G-->>F: Firebase ID token
    F->>A: POST /api/auth/login
    A-->>F: User and session cookie
    F-->>U: Open dashboard
    F->>A: GET /api/me on a later app load
    A-->>F: Session user or error
```

## Components

| Source file                                                                          | Responsibility and data flow                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend/src/pages/ProjectPage.jsx`                                                 | Loads the file tree and project metadata. Owns open tabs, the active tab, panel visibility, and the terminal socket ID. Passes `loadTree` to the explorer and AI chat.                                                                                                        |
| `frontend/src/components/Explorer.jsx` and `frontend/src/components/Folder.jsx`      | Render the file tree recursively. `Folder` can fetch a file by ID, create folders and files, rename nodes, and delete nodes. Mutations reload the tree. Opening a file passes its fetched data to the project page.                                                           |
| `frontend/src/components/Editor.jsx`                                                 | Loads the active file into Monaco. Compares the local buffer with the tab’s saved content to detect changes. Ctrl+S or Cmd+S calls `updateFile()`. A successful save updates the active tab and its entry in the open-tab list.                                               |
| `frontend/src/components/Preview.jsx`                                                | Walks the supplied tree, finds `index.html`, combines CSS and JavaScript content, and renders the result in a sandboxed iframe through `srcDoc`.                                                                                                                              |
| `frontend/src/components/AiChat.jsx`                                                 | Keeps the conversation in local state. Sends the current message and user/assistant history, renders assistant Markdown, and reloads the tree on `folder_created`, `file_created`, and `file_updated` events.                                                                 |
| `frontend/src/components/BottomPanel.jsx` and `frontend/src/components/Terminal.jsx` | The panel passes the project ID and `currentProject.owner` to Terminal. Terminal renders xterm, connects with Socket.IO, sends input and resize events, and writes returned terminal data to xterm. It reports the socket ID to the project page, which passes it to AI chat. |
| `frontend/src/components/Plans.jsx`                                                  | Calls the payment API helpers and invokes browser-side Razorpay Checkout.                                                                                                                                                                                                     |

```mermaid
flowchart TD
    Workspace["Project workspace"] --> Files["Explorer and editor"]
    Workspace --> Chat["AI chat"]
    Workspace --> Terminal["xterm terminal"]
    Files -->|"File reads and writes"| Gateway["API Gateway"]
    Chat -->|"Credentialed POST and SSE"| Gateway
    Terminal -->|"Socket.IO over WebSocket"| Service["Terminal Service"]
    Chat -->|"File mutation event"| Tree["Reload file tree"]
    Tree --> Files
    Tree --> Preview["Iframe preview"]
```

## State management

| Source file | State and actions |
| --- | --- |
| `frontend/src/redux/store.js` | Registers `user` and `project` reducers. |
| `frontend/src/redux/userSlice.js` | Stores `userData` and `isLoading`. `setUserdata()` assigns the user and ends loading. `setAuthChecked()` ends loading after an unsuccessful session check. |
| `frontend/src/redux/projectSlice.js` | Stores `projects`, `currentProject`, and `loading`. Includes actions for setting the list, current project and loading state, toggling a project’s star, and removing a project from the local list. |
| `frontend/src/pages/ProjectPage.jsx`, `components/Editor.jsx`, and `components/AiChat.jsx` | Keep workspace panels, tree and tabs, the editor buffer, and chat messages in component state. |

## API integration

| Source | Transport and calls |
| --- | --- |
| `frontend/src/utils/axios.js` | Shared Axios client. Uses `VITE_SERVER_URL` as the base URL and sets `withCredentials: true`. |
| `frontend/src/features/me.js`, `login.js`, and `logout.js` | Current user and authentication calls under `/api/me` and `/api/auth`. |
| `frontend/src/features/project.js` | Lists and creates projects, fetches or deletes by ID, fetches starred projects, and patches the star flag under `/api/project`. |
| `frontend/src/features/file.js` | Fetches trees and files, creates roots, folders and files, and updates, renames and deletes nodes under `/api/file`. |
| `frontend/src/features/ai.js` | Uses credentialed `fetch()` to send `POST /api/ai/chat/stream` with `projectId`, `message`, `history`, and `terminalSocketId`. Reads the response body incrementally and dispatches parsed SSE events. |
| `frontend/src/features/payment.js` | Sends `POST /api/payment/create-order` and `POST /api/payment/verify`. |
| `frontend/src/components/Terminal.jsx` | Uses `VITE_TERMINAL_URL` and forces the Socket.IO WebSocket transport. Emits `terminal:init`, `terminal:write`, and `terminal:resize`. Handles `terminal:ready` and `terminal:data`. |
| `frontend/src/utils/firebase.js` | Initializes Firebase Auth and exports the Google provider. Reads the `VITE_FIREBASE_API_KEY` configuration variable. |

## Verified behavior

These findings describe the reviewed code paths.

- **Logout method mismatch.** The frontend sends `GET /api/auth/logout`. Auth Service declares `POST /logout` under its gateway prefix.
- **Project root route mismatch.** After creating a project, Dashboard sends `POST /api/file/root`. File Service registers its root-folder handler at `POST /` under the `/api/file` prefix. A failed root request skips the rest of the dashboard’s success path, including the project-list refresh.
- **Terminal tree refresh is unwired.** `Terminal.jsx` listens for `terminal:files-changed` and can call an `onFilesChanged` prop, but `BottomPanel.jsx` does not pass that prop. AI chat separately receives a working callback in the component wiring through `ProjectPage.jsx`.
- **Preview loads tree data.** The iframe concatenates CSS and plain JavaScript from the tree. This implementation contains no bundling or module-resolution step. Editor save updates the tab state and does not reload the preview tree.
- **Editor buffers are local to the active file.** Changing the active tab resets the editor buffer from that file’s stored content. The editor does not keep a separate unsaved buffer per tab.
- **Chat is local to its mounted component.** `AiChat.jsx` stores messages in `useState` and builds the next request’s history from those messages. The component has no history persistence or restore path.

## Related components

- [[API-Gateway]]
- [[Auth-Service]]
- [[Firebase]]
- [[Project-Service]]
- [[File-Service]]
- [[AI-Service]]
- [[LangGraph]]
- [[Terminal-Service]]
- [[Payment-Service]]

## GitHub source references

- [Frontend entry point](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/main.jsx)
- [Routes and session bootstrap](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/App.jsx)
- [Frontend build configuration](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/vite.config.js)
- [Login](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Login.jsx) · [Firebase configuration](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/utils/firebase.js)
- [Dashboard](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Dashboard.jsx) · [Project workspace](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx)
- [Redux store and slices](https://github.com/gauravk1302/NextCode_main/tree/main/frontend/src/redux)
- [Monaco editor](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Editor.jsx) · [Explorer](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Explorer.jsx) · [Recursive file and folder actions](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Folder.jsx) · [Preview](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Preview.jsx)
- [AI chat](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/AiChat.jsx) · [SSE client](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/ai.js)
- [Terminal panel](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/BottomPanel.jsx) · [Terminal client](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Terminal.jsx)
- [Axios configuration](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/utils/axios.js) · [HTTP feature helpers](https://github.com/gauravk1302/NextCode_main/tree/main/frontend/src/features) · [Plans](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Plans.jsx)
- [Auth Service route declarations](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/routes/auth.route.js) · [File Service route declarations](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/routes/file.route.js)
