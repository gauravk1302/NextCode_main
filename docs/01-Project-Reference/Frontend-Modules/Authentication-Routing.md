# Authentication and Routing

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Initialization and route guards

`main.jsx` mounts the app with `BrowserRouter` and Redux `Provider`. `App.jsx` calls `getMe` once per mount. `features/me.js` sends `GET /api/me` through the credentialed Axios client. Success dispatches `setUserdata`. Failure dispatches `setAuthChecked` so the guards can resolve the loading state.

| Route | Guard and destination |
| --- | --- |
| `/login` | `PublicRoute` renders `Login` for an unauthenticated user and redirects a current user to `/`. |
| `/`, `/project/:id`, `/plans` | `ProtectedRoute` sends users without session data to `/login` and renders Dashboard, ProjectPage, or Plans for a current user. |

## Login and logout

`Login.jsx` calls Firebase Google popup sign-in, obtains an ID token, sends it to `POST /api/auth/login`, stores the returned user and navigates to `/`. Dashboard also contains a sign-in handler using `features/login.js`. Dashboard waits for `features/logout.js` before clearing user and project data. That helper sends GET, while Auth registers POST.

```mermaid
flowchart TD
    A["App mounts"] --> B["GET current user"]
    B -->|"Success"| C["Store session user"]
    B -->|"Failure"| D["End auth loading"]
    C --> E["Guard renders protected route"]
    D --> F["Guard routes to login"]
    F -->|"Login succeeds"| C
```

## Boundaries and related notes

The guards use Redux state to choose what the browser renders. Protected HTTP enforcement is handled by the gateway. Live popup sign-in, cross-origin cookies, and logout behavior were not tested.

[[Frontend]] · [[Firebase]] · [[Auth-Service]] · [[API-Gateway]]

## GitHub source

- [frontend/src/main.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/main.jsx)
- [frontend/src/App.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/App.jsx)
- [frontend/src/components/PublicRoute.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/PublicRoute.jsx)
- [frontend/src/components/ProtectedRoute.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/ProtectedRoute.jsx)
- [frontend/src/pages/Login.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Login.jsx)
- [frontend/src/features/me.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/me.js)
- [frontend/src/features/login.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/login.js)
- [frontend/src/features/logout.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/logout.js)
- [frontend/src/utils/axios.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/utils/axios.js)
