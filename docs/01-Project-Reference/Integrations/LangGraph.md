# LangGraph

> Source reviewed on GitHub `gauravk1302/NextCode_main`, branch `main`. This note describes the graph wired into the AI Service. Provider availability, execution results, and unpushed local changes were not verified.

## Overview

NextCode’s AI Service uses LangGraph to run a coding agent. For each accepted chat request, it compiles a graph whose model can inspect a project and modify files through File Service. The graph alternates between model calls and tool execution. The surrounding HTTP controller validates requests, deducts credits, and translates graph updates into events for the browser.

## Implementation and dependencies

| Source file | Function or dependency |
| --- | --- |
| `backend/services/ai/graph/graph.js` | `createCodingGraph()` uses `StateGraph`, `MessagesAnnotation`, `START`, and `END` from `@langchain/langgraph` and `ToolNode` from `@langchain/langgraph/prebuilt`. `getRecentMessages()` selects model context, and `shouldContinue()` routes the latest AI message. |
| `backend/services/ai/config/llm.js` | Creates a `ChatOpenRouter` instance from `@langchain/openrouter`. It configures `deepseek/deepseek-chat`, temperature `0`, and `maxTokens: 1024`. |
| `backend/services/ai/tools/file.tool.js` | `createFileTools()` binds `projectId` and `userId` into tools defined with `@langchain/core/tools` and Zod input schemas. |
| `backend/services/ai/config/fileService.js` | Calls File Service over HTTP using `FILE_SERVICE_URL` and supplies `x-user-id` from the tool context. |
| `backend/services/ai/routes/ai.routes.js` | Registers `POST /chat/stream` and delegates to `chatWithAIStream`. The gateway mounts AI Service at `/api/ai`. |
| `backend/services/ai/controllers/ai.controller.js` | `chatWithAIStream()` reads request context, builds LangChain messages, calls `graph.stream()`, and writes SSE. `buildHistory()` and `sendEvent()` handle history conversion and event output. |
| `backend/services/ai/config/deductCredits.js` | Sends a credit deduction request to Auth Service using `AUTH_SERVICE_URL` before graph execution. |

## Architecture

```mermaid
flowchart TD
    Browser["Frontend AI chat"] --> Gateway["API Gateway"]
    Gateway -->|"Session-derived x-user-id"| Controller["AI Service stream controller"]
    Controller -->|"Deduct credits"| Auth["Auth Service"]
    Controller -->|"Compile and stream"| Graph["LangGraph"]
    Graph -->|"Invoke model with bound tools"| Model["OpenRouter chat model"]
    Graph -->|"Execute requested tool calls"| Tools["File tool node"]
    Tools -->|"HTTP with x-user-id"| Files["File Service"]
    Controller -->|"Server-sent events"| Browser
```

## Request and graph execution

1. The browser posts the project ID, current message, history, and optional terminal socket ID to `/api/ai/chat/stream`. Gateway protection resolves the session and supplies `x-user-id`. AI Service validates the project ID, nonblank message, and user ID, then deducts credits through Auth Service before opening the SSE response.
2. `buildHistory()` takes the last six supplied history entries, keeps those with content and a user or assistant role, and converts them to `HumanMessage` or `AIMessage`. The controller appends the current message and starts `graph.stream()` with `streamMode: "updates"` and `recursionLimit: 40`.
3. The graph starts at `agent`. That node adds the project’s system prompt, selects up to the latest 12 graph messages, and retains the first human message as an extra entry if it has fallen outside the window. It calls the model with the bound file tools and returns the AI message to the graph state.
4. If the latest message is an `AIMessage` with tool calls, the graph enters the `tools` node. `ToolNode` runs the requested tools and returns their results to the message state. The next model turn can use those results. When the latest message has no tool calls, the graph ends.
5. The controller translates node updates into SSE. It emits `tool_start` for requested calls, file operation events or `tool_result` for tool outputs, `message` for assistant text, and `done` for successful completion. Errors after the SSE headers are sent use an `error` event. The frontend reloads the explorer tree on file creation and update events.

```mermaid
flowchart TD
    Start(["Start"]) --> Agent["Invoke model with prompt and recent messages"]
    Agent --> Calls{"Latest AI message requests tools?"}
    Calls -->|"Yes"| Tools["Run calls through ToolNode"]
    Tools -->|"Append tool results"| Agent
    Calls -->|"No"| End(["End"])
```

## Registered tools

| Tool | What it does |
| --- | --- |
| `get_tree` | Fetches the current project’s tree and produces a compact structure for model context. |
| `get_file` | Fetches a file by ID. |
| `create_folder` | Creates a folder in the project and returns a `folder_created` operation. |
| `create_file` | Creates a file in the project and returns a `file_created` operation. |
| `update_file` | Updates a file by ID and returns a `file_updated` operation. |

The tools use the project and user context bound when the graph is created. File Service handles the resulting HTTP requests.

## Technical decisions and limitations

- **Execution scope.** The controller creates a graph for each request. `compile()` receives no checkpointer, and this path supplies no persistent thread ID. Follow-up context comes from the history supplied with each request.
- **Streaming granularity.** The controller streams graph node updates. The agent node awaits `model.invoke()` and the controller emits assistant text from a completed agent message.
- **Terminal scope.** The controller passes `terminalSocketId` and `taskType` to `createCodingGraph()`, but the reviewed factory only reads `projectId` and `userId`. The registered tools have no terminal command or delete operation. The controller’s `command_result` branch classifies a possible result shape, while the active tool list establishes what the graph can call.
- **Credit timing.** Deduction happens before model and tool execution. The reviewed error path reports whether credits were deducted and contains no refund call.
- **Storage boundary.** The AI Service entry point initializes a MongoDB connection. The graph has no MongoDB checkpointer, and its file mutations go through File Service.

## Related components

- [[AI-Service]]
- [[API-Gateway]]
- [[Auth-Service]]
- [[File-Service]]
- [[Frontend]]
- [[Terminal-Service]]
- [[MongoDB]]

## GitHub source references

- [LangGraph factory and routing](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/graph/graph.js)
- [Model configuration](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/llm.js) · [AI Service dependencies](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/package.json)
- [File tool definitions](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/tools/file.tool.js) · [File Service client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/fileService.js)
- [Chat route](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/routes/ai.routes.js) · [Streaming controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/controllers/ai.controller.js)
- [Credit deduction client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/deductCredits.js) · [AI Service startup](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/index.js)
- [Gateway route mount](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js) · [Frontend event handling](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/AiChat.jsx)
