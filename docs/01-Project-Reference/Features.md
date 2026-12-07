# Features

## Implemented and verified

**Source-verified on GitHub main.** These are implemented code paths. Runtime outcomes still need verification.

- Firebase Google sign-in, Auth session creation, and the gateway’s current-user lookup.
- Project create, list, read, star, and delete handlers. File-tree reads, file editing, folder and file creation, rename, and soft deletion.
- Monaco editing and an iframe preview sourced from the project tree.
- AI chat over SSE, with credit deduction and five LangGraph file tools.
- Direct Socket.IO terminal, PTY input and output, and workspace synchronization through File Service.
- Razorpay order creation and signature verification, with a call to Auth to add credits.

## In progress

**Runtime verification pending:** sign-in and logout, project creation with its root folder, Explorer and Monaco save, AI stream and tool round-trip, terminal identity and workspace synchronization, and payment failure recovery.

| Source discrepancy | Verification impact |
| --- | --- |
| Frontend uses GET for logout, while Auth registers POST. | Verify the normal browser logout path. |
| Frontend requests `POST /api/file/root`, while File Service declares the root handler at `POST /`. | Verify project creation and root-folder creation together. |
| AI uses a fixed 10-credit deduction and registers file tools only. | Verify deduction and file tool execution. The active graph exposes no terminal command tool. |
| Direct terminal initialization uses client-supplied IDs, and the bottom panel does not wire the file-change refresh callback. | Verify socket identity checks and Explorer refresh after terminal edits. |
| Auth credit mutation routes lack caller-authentication middleware in the reviewed path. | Verify how those routes are exposed in the intended deployment. |
| Payment persists paid status before credit addition. | Verify retry behavior when the Auth call fails. |
| The tracked Compose file is empty. | Deployment topology and runtime health remain unverified. |

See [[Architecture]] for source references, [[Frontend]] for browser wiring, and [[Backend-Services]] for responsibilities and dependencies.

### Evidence and workflow notes

| Area | Reference |
| --- | --- |
| Google sign-in, session lookup, and logout | [[Authentication-Session-Flow]] |
| Project open, file tree, save, and preview | [[Dashboard-Projects]], [[File-Management-Flow]], [[Monaco-Editor]], [[Preview-System]] |
| Agent requests and streamed file events | [[AI-Agent-Execution-Flow]], [[AI-Chat]] |
| Interactive terminal and filesystem sync | [[Terminal-UI]], [[Terminal-File-Sync-Flow]] |
| Checkout and balance updates | [[Payment-Credits-Flow]] |
| Service startup and deployment state | [[Infrastructure]] |

The Terminal HTTP execute route and browser Socket.IO path are documented in [[Terminal-Service]] and [[SocketIO]]. Source inspection found an outbound command emit in the HTTP path and an inbound handler on the server, with no browser relay in the reviewed module.

## Planned

No roadmap entries were verified in the reviewed material.

> Keep the reference accurate. Do not mark a feature complete without verification.
