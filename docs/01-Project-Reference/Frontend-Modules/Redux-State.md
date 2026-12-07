# Redux State

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Store and reducers

`redux/store.js` registers `user` and `project`. The Redux `Provider` is installed in `main.jsx`. Pages and route guards select state through `react-redux`.

| Slice | Initial state and mutation |
| --- | --- |
| `redux/userSlice.js` | `userData: null`, `isLoading: true`. `setUserdata` replaces the user and clears loading. `setAuthChecked` clears loading. |
| `redux/projectSlice.js` | Empty `projects`, null `currentProject`, and false `loading`. `setProjects`, `setCurrentProject` and `setLoading` replace their fields. `starProject` toggles a matching row and `setDeleteProject` filters the matching ID. |

## Data flow and boundaries

App bootstrap and login dispatch user data. Route guards use user data and loading. Dashboard replaces the project list after API fetches and dispatches updates after successful star and delete flows. ProjectPage puts loaded project detail in `currentProject`. BottomPanel reads the current project and its owner for terminal initialization. Editors, chat messages, panel visibility, the file tree, and terminal connection use component state or refs.

```mermaid
flowchart TD
    Auth["App bootstrap and login"] --> User["Redux user slice"]
    User --> Guards["Route guards"]
    Dash["Dashboard API responses"] --> Projects["Redux project slice"]
    Page["Project detail API response"] --> Projects
    Projects --> Panel["Dashboard and bottom panel"]
```

The reviewed store has no persistence middleware. Refresh re-runs the session lookup and page data loads.

[[Frontend]] · [[Authentication-Routing]] · [[Terminal-UI]] · [[Project-Service]]

## GitHub source

- [frontend/src/main.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/main.jsx)
- [frontend/src/redux/store.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/redux/store.js)
- [frontend/src/redux/userSlice.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/redux/userSlice.js)
- [frontend/src/redux/projectSlice.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/redux/projectSlice.js)
- [frontend/src/App.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/App.jsx)
- [frontend/src/pages/Dashboard.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Dashboard.jsx)
- [frontend/src/pages/ProjectPage.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx)
- [frontend/src/components/BottomPanel.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/BottomPanel.jsx)
