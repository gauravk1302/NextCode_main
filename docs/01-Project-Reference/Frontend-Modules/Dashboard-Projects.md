# Dashboard Projects

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Project list and navigation

`pages/Dashboard.jsx` keeps the selected sidebar section, modal visibility, and pending UI state in React. It reads the project list from Redux. `features/project.js` calls the gateway for list, starred list, create, read-by-ID, delete, and star toggle. Dashboard loads the list appropriate to its selected section and dispatches the returned rows. Opening a row navigates to `/project/:id`.

## Mutations and state

| Interaction | Source flow |
| --- | --- |
| Create | `components/CreateProjectModal.jsx` gathers name and description. Dashboard sends `POST /api/project`. On success it uses the returned ID and name for separate root creation. Only after that request finishes does Dashboard close the modal, select Projects and fetch the list again. |
| Toggle star | Dashboard invokes `PATCH /api/project/:id/star`, updates Redux on success, and removes unstarred entries from the starred view as appropriate. |
| Delete | `components/ProjectCard.jsx` manages confirmation and pending state. Dashboard calls `DELETE /api/project/:id` and removes the row after success. |

```mermaid
sequenceDiagram
    participant U as Create project modal
    participant D as Dashboard
    participant P as Project API
    participant F as File API
    U->>D: Submit name and description
    D->>P: Create project
    P-->>D: Project ID and name
    D->>F: Request root creation
    alt Root request succeeds
        D->>P: Refresh project list
    else Root request fails
        Note over D: Catch error before normal refresh
    end
```

## Limitations and related notes

`features/file.js` sends the root request to `/api/file/root`, while File Service exposes the handler at its service root. The project may already exist when the UI root request fails. End-to-end create, navigation, star, and delete behavior were not exercised.

[[Frontend]] · [[Project-Service]] · [[File-Service]] · [[Redux-State]]

## GitHub source

- [frontend/src/pages/Dashboard.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Dashboard.jsx)
- [frontend/src/components/ProjectCard.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/ProjectCard.jsx)
- [frontend/src/components/CreateProjectModal.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/CreateProjectModal.jsx)
- [frontend/src/features/project.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/project.js)
- [frontend/src/features/file.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/file.js)
