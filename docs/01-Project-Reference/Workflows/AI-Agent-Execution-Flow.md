# AI Agent Execution Flow

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Request to graph

The browser posts project ID, message, recent history, and optional terminal socket ID through the gateway. Gateway supplies session-derived `x-user-id`. AI validates context, then calls Auth's `POST /credits/deduct` with the current fixed charge of 10. Insufficient credit returns `402`, while other deduction failures use `503` before SSE. Valid requests open the stream and build a per-request graph.

Controller history takes up to six recent entries before filtering for user/assistant text. The graph's agent prepends the system prompt, uses a recent message window of 12 plus the first human message if outside the window, invokes OpenRouter, and routes tool calls through `ToolNode`. The controller streams graph updates with recursion limit 40.

```mermaid
sequenceDiagram
    participant B as Browser through gateway
    participant A as AI controller
    participant C as Auth Service
    participant L as LangGraph and OpenRouter
    participant F as File Service
    B->>A: POST chat stream
    A->>C: Deduct credits
    alt Deduction accepted
        A-->>B: Open SSE
        A->>L: Start per-request graph
        loop When the model requests tools
            L->>F: Read tree or create, read, or update file data
            F-->>L: Result
            L-->>A: Tool update
            A-->>B: SSE tool or file event
        end
        L-->>A: Completed agent message
        A-->>B: Message and done
    else Deduction rejected
        A-->>B: JSON error
    end
```

## Output and failure boundaries

The controller emits tool events, completed assistant messages, completion metadata, and post-header SSE errors. Chat refreshes the tree on supported file mutation events. The active tool list has neither command execution nor deletion. The socket ID is submitted but the graph factory does not consume it. There is no persistent checkpointer and no refund handler in the reviewed AI error path.

[[AI-Chat]] · [[AI-Service]] · [[LangGraph]] · [[Auth-Service]] · [[File-Service]]

## GitHub source

- [frontend/src/features/ai.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/ai.js)
- [frontend/src/components/AiChat.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/AiChat.jsx)
- [backend/services/ai/controllers/ai.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/controllers/ai.controller.js)
- [backend/services/ai/graph/graph.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/graph/graph.js)
- [backend/services/ai/tools/file.tool.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/tools/file.tool.js)
- [backend/services/ai/config/deductCredits.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/deductCredits.js)
