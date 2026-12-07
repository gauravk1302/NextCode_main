# Preview System

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Inputs and document generation

`pages/ProjectPage.jsx` passes its loaded file tree to `components/Preview.jsx`. The page keeps preview visibility and fullscreen state, with Escape exiting fullscreen. `Preview` recursively visits the tree, assigning HTML from a file named `index.html` and concatenating all file contents with `.css` or `.js` suffixes. With no nonempty HTML it renders an explanatory placeholder.

`srcDoc` is memoized against the tree and a refresh counter. CSS goes into a style element near the end of the head when that tag exists. JavaScript goes into a script element near the end of the body when available. The iframe sandbox has `allow-scripts allow-forms allow-modals`. Refresh increments the counter and remounts the iframe.

```mermaid
flowchart TD
    Tree["Project file tree"] --> Scan["Walk file and folder records"]
    Scan --> HTML{"Nonempty index.html?"}
    HTML -->|"Yes"| Inject["Inject combined CSS and JavaScript"]
    HTML -->|"No"| Placeholder["Show placeholder document"]
    Inject --> Frame["Sandboxed iframe srcDoc"]
    Placeholder --> Frame
```

## Limitations

This path has no bundling, package resolution, or server startup. If multiple matches appear, the last visited `index.html` supplies the HTML. The refresh action remounts the iframe using the current tree, and editor save changes the tab without reloading the tree. Runtime preview and sandbox behavior were not exercised.

[[Frontend]] · [[Monaco-Editor]] · [[File-Explorer]]

## GitHub source

- [frontend/src/components/Preview.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Preview.jsx)
- [frontend/src/pages/ProjectPage.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx)
- [frontend/src/components/Editor.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Editor.jsx)
