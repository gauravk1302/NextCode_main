# File Explorer

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Component boundaries

`pages/ProjectPage.jsx` receives the project ID from routing and calls `getTree(id)`. It supplies the tree, reload function, file-open callback, and create-target state to `components/Explorer.jsx`. Explorer renders the root entries and refresh action. `components/Folder.jsx` recursively renders folders and files, keeps expansion and context-menu state, and shows create and rename inputs. `utils/fileIcons.js` supplies icon and folder-color metadata.

## Interactions and API

| Interaction | Request and UI update |
| --- | --- |
| Initial load or refresh | `GET /api/file/tree/:projectId` via `features/file.js`. ProjectPage replaces its tree with the response array. |
| Open a file | `GET /api/file/:id`. The file record is handed to ProjectPage to activate or open an editor tab. |
| Create a child folder or file | Use the selected folder’s ID as `parentId`. Send `POST /api/file/folder` or `/api/file/file`, reset the input state on success, and reload. Newly created files can be opened from the response. |
| Rename | Send `PUT /api/file/:id` with the new name. On success exit rename mode and reload. The component can surface rename errors. |
| Delete | Send `DELETE /api/file/:id` and reload. File Service performs soft deletion. |

```mermaid
flowchart TD
    A["Project page loads tree"] --> B["Explorer renders recursive nodes"]
    B -->|"Open file"| C["Fetch record and open editor tab"]
    B -->|"Create, rename, or delete"| D["Send File API mutation"]
    D -->|"Success"| A
    D -->|"Failure"| E["Handle error in node component"]
```

## Limitations and related notes

Explorer refresh updates the tree. Tab and buffer state is managed independently. The File root URL mismatch affects the preceding Dashboard create flow. Terminal-originated tree refresh remains unwired through the bottom panel.

[[Frontend]] · [[File-Service]] · [[Monaco-Editor]]

## GitHub source

- [frontend/src/pages/ProjectPage.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx)
- [frontend/src/components/Explorer.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Explorer.jsx)
- [frontend/src/components/Folder.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Folder.jsx)
- [frontend/src/features/file.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/file.js)
- [frontend/src/utils/fileIcons.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/utils/fileIcons.js)
