# AI Chat

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Interaction and state

`components/AiChat.jsx` stores `messages`, `input`, and `loading` in React state. It trims input, skips blank or overlapping sends, appends a user message, and builds history from prior user and assistant entries. Tool badges stay out of the history payload. Markdown uses `react-markdown` with GFM and syntax-highlighted code blocks with a copy action.

## Request and response handling

`features/ai.js` sends a credentialed `POST /api/ai/chat/stream` with project ID, message, history and optional terminal socket ID. It checks the HTTP response, reads streaming bytes through `TextDecoder`, splits SSE frames on blank lines, parses JSON, and calls the component’s event callback. The reader lock is released in `finally`.

| Event | Client handling |
| --- | --- |
| `folder_created`, `file_created`, `file_updated` | Add a badge and await `onFilesChanged`, which ProjectPage wires to `loadTree`. |
| `command_result` | Display a command badge when received. |
| `message` | Append an assistant message or replace an adjacent assistant message’s text. |
| `error` | Throw into the send handler, which adds an assistant error message. |
| `start`, `tool_start`, other unhandled event types | No rendered action in the callback. |

```mermaid
sequenceDiagram
    participant U as Chat component
    participant A as SSE client
    participant S as AI Service via gateway
    participant P as Project page
    U->>A: Send prompt and history
    A->>S: POST chat stream
    S-->>A: SSE frames
    A-->>U: Parsed events
    opt File mutation
        U->>P: Reload project tree
    end
    U->>U: Clear loading on completion or error
```

## Limitations and related notes

Conversation state lives with the mounted component. The reviewed graph binds file tools only, despite the browser submitting a terminal socket ID and recognizing a command result event. Chat streaming through a deployed proxy was not tested.

[[Frontend]] · [[AI-Service]] · [[LangGraph]] · [[File-Service]]

## GitHub source

- [frontend/src/components/AiChat.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/AiChat.jsx)
- [frontend/src/features/ai.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/ai.js)
- [frontend/src/pages/ProjectPage.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/ProjectPage.jsx)
