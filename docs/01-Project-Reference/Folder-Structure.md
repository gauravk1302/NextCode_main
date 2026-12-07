# Folder Structure

Project root: `D:\Vibe code editor\nextCode`

## Major directories from the provided file tree
- `frontend/` - frontend application
- `backend/gateway/` - API gateway
- `backend/services/ai/` - AI service code
- `backend/services/auth/` - auth service code
- `backend/services/file/` - file service code
- `backend/services/payment/` - payment service code
- `backend/services/project/` - project service code
- `backend/services/terminal/` - terminal service code
- `backend/shared/redis/` - shared Redis code

> Paths are verified from the shared file tree; running status is not implied.

## Important files and roles

### GitHub main structure

Each directory below has a verified source or configuration file. The tree shows the paths relevant to the architecture review.

```text
NextCode_main/
├── AGENTS.md
├── docs/
│   └── AI_CONTEXT.md
├── frontend/
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── components/
│       ├── features/
│       ├── pages/
│       ├── redux/
│       └── utils/
└── backend/
    ├── docker-compose.yml
    ├── gateway/
    │   ├── index.js
    │   ├── controllers/
    │   ├── middleware/
    │   └── utils/
    ├── services/
    │   ├── ai/
    │   ├── auth/
    │   ├── file/
    │   ├── payment/
    │   ├── project/
    │   └── terminal/
    └── shared/
        └── redis/
            └── redis.js
```

| Path | Role | Source |
| --- | --- | --- |
| `frontend/src/main.jsx` and `frontend/src/App.jsx` | Frontend boot, Router and Redux wiring, and session bootstrap. | [Boot](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/main.jsx) · [Routes](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/App.jsx) |
| `backend/gateway/index.js` | HTTP middleware and proxy mounts. | [Gateway](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/index.js) |
| `backend/services/*/index.js` | Per-service entry points. Terminal starts an HTTP server with Socket.IO. | [AI](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/ai/index.js) · [Auth](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/index.js) · [File](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/file/index.js) · [Project](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/project/index.js) · [Payment](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/index.js) · [Terminal](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/terminal/index.js) |
| `backend/shared/redis/redis.js` | Shared Redis client used by the gateway and Auth Service. | [Redis client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/shared/redis/redis.js) |
| `backend/docker-compose.yml` | Tracked file with no Compose service definitions in the reviewed source. | [Compose file](https://github.com/gauravk1302/NextCode_main/blob/main/backend/docker-compose.yml) |

See [[Architecture]], [[Frontend]], and [[Backend-Services]].

## Changes to the structure

The checkout path and Project Reference notes describe the local vault. The local [[00-Project-Map|Project Map]] exists, while GitHub returned `404` for `docs/01-Project-Reference/00-Project-Map.md` on `main` during this review. Keep the source-backed tree and local notes current against their respective sources.
<!-- Keep this up to date yourself. -->

## Local documentation folders

| Location in the vault | Contents |
| --- | --- |
| `01-Project-Reference/Backend/` | Service responsibilities, HTTP routes, authentication and dependencies. See [[Backend-Services]]. |
| `01-Project-Reference/Integrations/` | Provider and data-store wiring. See [[00-Project-Map#Integrations|Integrations]]. |
| `01-Project-Reference/Frontend-Modules/` | Component-level behavior and UI-to-API wiring. See [[00-Project-Map#Frontend Modules|Frontend Modules]]. |
| `01-Project-Reference/Workflows/` | Request traces and cross-service data flow. See [[00-Project-Map#Workflows|Workflows]]. |
| `01-Project-Reference/Infrastructure.md` | Startup dependencies and source-confirmed configuration names. See [[Infrastructure]]. |
