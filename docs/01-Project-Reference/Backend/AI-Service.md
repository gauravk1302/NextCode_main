# AI Service

> **Documentation status:** Verified against the GitHub `main` branch source on 2026-11-14. This describes code present in the repository, **not** a confirmed runtime or production deployment. Local unpushed changes may differ.

## Related Components
- [[API-Gateway]]
- [[File-Service]]
- [[Auth-Service]]
- [[LangGraph]]
- [[MongoDB]]

## Source Code

Repository: [gauravk1302/NextCode_main](https://github.com/gauravk1302/NextCode_main)  
Service root: `backend/services/ai/`

| File | Responsibility |
| --- | --- |
| `index.js` | Starts the Express app, mounts routes and initiates the MongoDB connection |
| `routes/ai.routes.js` | Exposes `POST /chat/stream` |
| `controllers/ai.controller.js` | Validates requests, deducts credits, streams LangGraph events over SSE and handles errors |
| `config/llm.js` | Configures the OpenRouter chat model |
| `graph/graph.js` | Defines the coding-agent system prompt and LangGraph execution loop |
| `tools/file.tool.js` | Declares five filesystem tools available to the coding agent |
| `config/fileService.js` | Sends HTTP requests to File Service and forwards `x-user-id` |
| `config/deductCredits.js` | Calls Auth Service to deduct credits |
| `config/db.js` | Connects Mongoose to MongoDB using `MONGODB_URI` |

## Purpose

The AI Service powers the coding-agent workflow inside NextCode. It accepts a project-specific chat request, configures a LangGraph agent with file-management tools, streams progress/events to the caller, and uses File Service APIs to inspect or change project files.

**Important distinction:** The system prompt instructs the agent to create and modify files, but the existence of prompts and tools does not by itself prove that every project-generation task runs successfully.

## Technology and Configuration

| Area | Verified implementation |
| --- | --- |
| Runtime | Node.js / Express (`type: module`) |
| Orchestration | `@langchain/langgraph` (`StateGraph`, `ToolNode`) |
| Model provider | `@langchain/openrouter` (`ChatOpenRouter`) |
| Configured model | `deepseek/deepseek-chat` |
| Model parameters | `temperature: 0`, `maxTokens: 1024` |
| Validation of tool inputs | `zod` |
| Database connection | `mongoose.connect(process.env.MONGODB_URI)` |
| Server port | `process.env.PORT` (no fixed port hardcoded in the entry file) |
| File Service base URL | `FILE_SERVICE_URL`; fallback `http://localhost:8003` |
| Credits endpoint | `${AUTH_SERVICE_URL}/credits/deduct` |

The AI Service connects to MongoDB at startup. The verified agent file tools themselves invoke the separate File Service over HTTP; do not assume file contents are stored directly by the AI Service.

## How It Works

1. The API Gateway mounts the protected AI route under `/api/ai` and forwards requests to AI Service. The AI Service declares `POST /chat/stream` under its own router.
2. The controller reads `projectId`, `message`, optional `history`, and optional `terminalSocketId` from the request body. It reads `userId` from the `x-user-id` header.
3. The controller rejects requests with a missing `projectId`, blank `message`, or missing `userId`.
4. It classifies the requested task (e.g. debug/small edit/project/code), then calls Auth Service to deduct credits **before opening the SSE stream**.
5. It creates a LangGraph instance with `projectId` and `userId`, prepares recent conversation messages, and starts the graph stream in `updates` mode.
6. The agent invokes the configured LLM with its system prompt and bound filesystem tools. If the LLM produces tool calls, LangGraph routes execution to `ToolNode`, then returns to the agent.
7. File tools call File Service HTTP endpoints, passing `x-user-id`. The controller sends SSE events representing agent messages, tool activity, file/folder operations, completion, or errors.

## Request Flow

```mermaid
flowchart TD
    A[NextCode frontend] --> B[API Gateway /api/ai]
    B --> C[AI Service POST /chat/stream]
    C --> D{Validate request}
    D -->|Invalid| E[HTTP 400 or 401]
    D -->|Valid| F[Auth Service credit deduction]
    F -->|Failed| G[HTTP 402 or 503]
    F -->|Success| H[Open SSE stream]
    H --> I[LangGraph agent]
    I --> J[OpenRouter DeepSeek chat model]
    J --> K{Tool calls?}
    K -->|Yes| L[LangGraph ToolNode]
    L --> M[File Service HTTP API]
    M --> I
    K -->|No| N[Final agent message]
    N --> O[SSE done]
```

The arrows describe the code path, **not** a measured live request trace.

## LangGraph Agent

The graph defined in `graph/graph.js` has two nodes: `agent` and `tools`.

```mermaid
flowchart LR
    S([START]) --> A[agent]
    A -->|tool calls exist| T[tools]
    T --> A
    A -->|no tool calls| E([END])
```

- State uses `MessagesAnnotation`.
- The model is bound to the five tools returned by `createFileTools({ projectId, userId })`.
- `ToolNode` executes tool calls and returns their results to the agent.
- The agent prompt emphasizes inspecting the file tree, reading existing files before updates, preventing duplicates, and completing small, consistent applications.
- The graph limits its message context to up to **12 recent messages**, preserving the first user message if it falls outside that window. Separately, the controller reads up to **6 recent items** from the supplied conversation history before adding the current user message.
- The controller sets a LangGraph `recursionLimit` of **40**.
- The agent system prompt prohibits shell commands for project generation. **No `run_command` tool is exposed** in the verified `createFileTools` return array.

## Available Agent File Tools

| Tool | Purpose | Important behavior |
| --- | --- | --- |
| `get_tree` | Fetch project file/folder structure | Uses `projectId` and `userId`; returns compact tree with IDs |
| `get_file` | Read an existing file by ID | Rejects IDs that refer to folders |
| `create_folder` | Create a new folder | Uses `projectId`, `parentId`, and name |
| `create_file` | Create a new project file | Uses `projectId`, `parentId`, name, content, and optional language |
| `update_file` | Replace content of an existing file | Uses a file ID and complete content; prompt requires reading existing file first |

**Not currently an exposed agent tool:** `config/fileService.js` exports a `deleteFile()` HTTP helper, but `tools/file.tool.js` does **not** include a `delete_file` tool in the array provided to LangGraph. Do not document agent deletion as implemented without verifying a later code change.

## API Contract

**Internal AI Service route:** `POST /chat/stream`  
**API Gateway mount:** `/api/ai` (protected by the gateway's `protect` middleware)

Expected request fields (from controller code):

| Field | Required? | Notes |
| --- | --- | --- |
| `projectId` | Yes | Project on which the agent operates |
| `message` | Yes | Nonempty user request |
| `history` | No | Defaults to an empty array; controller filters to user/assistant messages |
| `terminalSocketId` | No | Accepted by controller; no terminal execution tool is exposed by the inspected graph |
| `x-user-id` header | Yes | Read by AI controller; gateway proxy helper is responsible for forwarding user context |

### Server-Sent Events (SSE)

The controller sends `Content-Type: text/event-stream; charset=utf-8` and emits events including:

- `start` — initial task and credit information
- `tool_start` — emitted when the agent requests a tool
- `message` — text produced by the agent
- `folder_created`, `file_created`, `file_updated` — operation events when returned by tools
- `tool_result` — general result if no special operation type applies
- `done` — completed stream with result and credit information
- `error` — streamed error once headers have already been sent

The controller also has a `command_result` event handling branch; this **does not prove** that command execution is exposed to the agent. SSE heartbeat comments are written periodically while streaming.

## Credit Handling

- Task classification is implemented in `getTaskType()`.
- A `CREDIT_COST` mapping is declared for task types, but the inspected controller currently sets `requiredCredits = 10` unconditionally.
- `deductCredits()` requests `POST ${AUTH_SERVICE_URL}/credits/deduct` with `amount` and `userId`.
- An insufficient-credit error can return **HTTP 402**; an inability to verify/deduct credits can return **HTTP 503** before SSE begins.
- Whether a failed agent task leads to a refund is **not established** by the inspected files. Do not assume it does.

## Verification and Open Questions

**Source verified:** Express route, OpenRouter model config, LangGraph topology, five tool names and schemas, File Service HTTP helper, credit-deduction path, SSE implementation, and MongoDB startup connection.

**Not runtime verified:** End-to-end task completion, actual tool authorization behavior, frontend event rendering, MongoDB health, concurrent request behavior, deployment configuration, and whether local unpushed changes differ from GitHub `main`.

When updating this note after local development, compare the actual local source first. Avoid recording a feature as working without a reproducible test.

## GitHub Source References

- [AI Service entry point](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/index.js)
- [AI routes](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/routes/ai.routes.js)
- [AI controller / streaming and credits](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/controllers/ai.controller.js)
- [LLM configuration](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/llm.js)
- [LangGraph state machine](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/graph/graph.js)
- [File tools](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/tools/file.tool.js)
- [File Service HTTP client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/fileService.js)
- [Credit deduction client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/deductCredits.js)
- [MongoDB connection](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/config/db.js)
- [API Gateway mount](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js)
