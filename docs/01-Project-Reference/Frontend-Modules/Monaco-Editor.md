# Monaco Editor

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Props and local state

`components/Editor.jsx` renders `@monaco-editor/react`. `pages/ProjectPage.jsx` owns `openTabs` and `activeTab` and opens files selected from the tree by ID. The editor defines its theme before mount and sets the language from the file record, with plaintext as fallback. Tab names and icons come from the file record and `utils/fileIcons.js`.

The editor keeps one `code` buffer. On active-tab changes it loads `activeTab.content`. Dirty state compares that buffer with the saved content of the active file. Closing a tab removes it from the list, and closing the active one selects a remaining tab if available.

## Save and failure behavior

Ctrl+S or Cmd+S prevents the browser save action and runs `save()`. The handler skips a missing or unchanged tab. `features/file.js` sends `PUT /api/file/:id` with `{content}` using the shared credentialed Axios client. On success the editor replaces the content in both the active-tab record and the matching open-tab entry. Failures are logged.

```mermaid
flowchart TD
    A["Open file record"] --> B["Load Monaco buffer"]
    B --> C["Edit and compare saved content"]
    C --> D{"Save shortcut and dirty?"}
    D -->|"Yes"| E["PUT file content"]
    E -->|"Success"| F["Update active and open tab records"]
    E -->|"Failure"| G["Log error and keep dirty buffer"]
    D -->|"No"| B
```

## Limitations and related notes

Switching tabs reinitializes the single buffer, so there is no per-tab unsaved draft. The save handler does not reload the tree used by Preview. The editor save path and conflict handling were not run.

[[Frontend]] · [[File-Service]]

## GitHub source

- [frontend/src/components/Editor.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Editor.jsx)
- [frontend/src/pages/ProjectPage.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx)
- [frontend/src/features/file.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/file.js)
- [frontend/src/utils/fileIcons.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/utils/fileIcons.js)
