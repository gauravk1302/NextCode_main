# Dockerfile - File

## 1. Build the File image

Current `backend/services/file/Dockerfile`:

```dockerfile
FROM node:22-alpine

WORKDIR /app/services/file

COPY services/file/package.json services/file/package-lock.json ./
RUN npm ci --omit=dev

COPY services/file ./

ENV NODE_ENV=production
USER node
EXPOSE 8003
CMD [ "node","index.js" ]
```

The corrected Dockerfile sets `NODE_ENV=production`. The File service greeting was confirmed again after the correction.

Run from the NextCode project root:

```powershell
docker build -f ./backend/services/file/Dockerfile -t nextcode-file ./backend
```

### Why File uses one WORKDIR and one install

The File service uses its own dependencies and imports no shared Redis client. Its package files, dependencies and entry point can all live in `/app/services/file`. The build context is still `backend`, so the source in `COPY services/file ./` is the laptop's `backend/services/file` directory.

| Service | What its Docker setup needs |
| --- | --- |
| [[Dockerfile - Gateway]] | Installs backend dependencies in `/app` for shared code, then Gateway dependencies in `/app/gateway`. Gateway checks Redis sessions for protected File requests. |
| [[Dockerfile - Auth]] | Installs backend dependencies for the shared Redis client and Auth dependencies in `/app/services/auth`. Compose also mounts Auth's Firebase key. |
| File | Installs File dependencies once. Compose supplies its own environment, including port 8003. |

## 2. Join the network and configure Gateway

Relevant settings from `backend/compose.gateway.yml` (excerpt):

```yaml
services:
  file:
    image: nextcode-file
    env_file: ./services/file/.env
    networks:
      - nextcode

  gateway:
    environment:
      FILE_SERVICE: http://file:8003
    networks:
      - nextcode

networks:
  nextcode:
    external: true
    name: nextcode-net
```

## 3. Start and verify

```powershell
docker compose -f ./backend/compose.gateway.yml config --services
docker compose -f ./backend/compose.gateway.yml up -d file gateway
docker compose -f ./backend/compose.gateway.yml exec gateway node -e "fetch(process.env.FILE_SERVICE).then(async r => console.log(r.status, await r.text()))"
```

**Verified flow:** Gateway container → `http://file:8003/` on `nextcode-net` → File container → Gateway container receives `200 {"message":"Hello from file Service"}`.

Compose startup logs confirmed `File Service started at 8003.` followed by `DB Connected.`. This verifies the File container's MongoDB connection at startup.

The laptop launches the command. The HTTP request starts inside the Gateway container. The protected laptop route `/api/file` is covered during login testing.

[[Docker Service Setup Flow]] · [[01-Project-Reference/Backend/File-Service|File service reference]]