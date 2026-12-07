
# NextCode - AI Agent Instructions

## Project
NextCode is an AI-powered code editor.

## Before Every Task
1. Read docs/AI_CONTEXT.md first.
2. Understand the current project architecture.
3. Read relevant source code files.
4. Check existing implementations before suggesting changes.
5. Never assume a feature is working without verification.

## Project Structure
- frontend/ - React + Vite application
- backend/gateway/ - API Gateway
- backend/services/ai/ - AI Service
- backend/services/auth/ - Authentication
- backend/services/file/ - File Management
- backend/services/payment/ - Payments
- backend/services/project/ - Projects
- backend/services/terminal/ - Terminal

## Coding Rules
- Do not modify unrelated files.
- Preserve existing working functionality.
- Explain every major change.
- Provide complete updated files when requested.
- Use Hinglish for explanations.
- Never expose passwords, tokens or API keys.

## Memory Rules - Two Separate Knowledge Areas

### A. Project Reference: READ BEFORE PROJECT ANSWERS
- Always read `docs/AI_CONTEXT.md` and the relevant user-maintained notes under `docs/01-Project-Reference/` before handling a NextCode question, when files are accessible.
- This section describes the current project, architecture, file structure, services and features.
- Only the project owner curates and approves Project Reference contents.
- You may inspect relevant source files as needed for a bug fix or implementation, and verify documentation against code.
- Never silently modify Project Reference or `docs/AI_CONTEXT.md`.

### B. Development History: DO NOT READ BY DEFAULT
- Do not read `docs/02-Development-History/` for ordinary project-understanding questions, debugging or coding tasks.
- Read a specific Development History note only if the user explicitly requests it, or when necessary to update that specific note after a verified solution.
- After a bug is verified fixed, prepare or locally write a factual note under `docs/02-Development-History/Drafts/` describing the problem, root cause, final fix, files changed and verification.
- After a new feature is verified, prepare or locally write a factual feature note under the same Drafts folder.
- Do not treat proposed fixes or unverified tests as successful solutions.
- Ask the owner to review local note changes. The owner decides what gets kept or published.

### Git / Approval Safety
- Do not commit, push, open a pull request or merge changes unless the owner explicitly directs that specific action.
- Never enable automatic Git sync or auto-push.
- Local code changes are made by the owner with AI guidance unless the owner explicitly authorizes an editing tool.
- If local files are inaccessible (e.g., standard ChatGPT web chat), output the proposed Markdown note for the owner instead of claiming to have edited Obsidian.
- Never expose or commit secrets, environment variables with credentials, tokens or private user data.

## If Documentation Is Missing
Tell the user what could not be accessed.
Do not invent project details.

