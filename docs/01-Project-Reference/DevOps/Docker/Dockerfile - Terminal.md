# Dockerfile - Terminal

## 1. Build the image

`backend/services/terminal/Dockerfile`

```dockerfile
FROM node:22-alpine

WORKDIR /app/services/terminal

COPY services/terminal/package.json services/terminal/package-lock.json ./

RUN apk add --no-cache bash \
    && apk add --no-cache --virtual .build-deps python3 make g++ \
    && npm ci --omit=dev \
    && apk del .build-deps

COPY services/terminal ./

ENV NODE_ENV=production
ENV SHELL=/bin/bash
USER node
EXPOSE 8004
CMD [ "node","index.js" ]
```

Terminal uses `node-pty` to start a shell. Python, Make and the C++ compiler are available during `npm ci` to build the native module. The Dockerfile removes that build group afterward. Bash stays in the image and runs as the `node` user when the service opens a terminal session.

From the NextCode project root:

```powershell
docker build -f ./backend/services/terminal/Dockerfile -t nextcode-terminal ./backend
```

## 2. Configure and start the containers

Relevant excerpt from `backend/compose.gateway.yml`:

```yaml
services:
  terminal:
    image: nextcode-terminal
    env_file: ./services/terminal/.env
    environment:
      FILE_SERVICE_URL: http://file:8003
    ports:
      - "127.0.0.1:8004:8004"
    networks:
      - nextcode

  gateway:
    environment:
      TERMINAL_SERVICE: http://terminal:8004
    networks:
      - nextcode

networks:
  nextcode:
    external: true
    name: nextcode-net
```

Gateway uses the service name for HTTP requests. The published loopback port gives the laptop browser a direct address for Socket.IO.

```powershell
docker compose -f ./backend/compose.gateway.yml config --services
docker compose -f ./backend/compose.gateway.yml up -d terminal gateway
```

## 3. Trace and verify

```mermaid
flowchart TD
    G["Gateway container"] -->|"HTTP /health on port 8004"| T["Terminal container"]
    L["Laptop browser"] -.->|"Socket.IO browser terminal on localhost:8004"| T
    T -->|"GET file:8003"| F["File container"]
    T -->|"node-pty spawns shell"| B["Bash inside Terminal container"]
```

| Test run from PowerShell | Confirmed result |
| --- | --- |
| `docker compose -f ./backend/compose.gateway.yml exec gateway node -e "fetch(new URL('/health', process.env.TERMINAL_SERVICE)).then(async r => console.log(r.status, await r.text()))"` | HTTP 200, service terminal, port 8004 |
| `docker compose -f ./backend/compose.gateway.yml exec terminal node -e "fetch(process.env.FILE_SERVICE_URL).then(async r => console.log(r.status, await r.text()))"` | HTTP 200, Hello from file Service |
| `docker compose -f ./backend/compose.gateway.yml exec terminal node -e "const pty = require('node-pty'); const shell = pty.spawn(process.env.SHELL, ['-c', 'echo PTY_OK']); shell.onData(data => process.stdout.write(data)); shell.onExit(e => process.exitCode = e.exitCode);"` | PTY_OK |

## 4. Browser terminal and project files

| Test | Observed result | Why we checked |
| --- | --- | --- |
| Open App.jsx in the editor and read it with `cat App.jsx` in the browser terminal | Both showed Header and LandingPage. The shell found App.jsx in its current project directory. | Checks that browser input reaches the shell and that the shell can read this project's files. |
| Edit App.jsx in the editor, save and run `head -n 1 App.jsx` | The save request returned 200. The open terminal still read an older comment. After refreshing the page, it read the latest comment. Removing the comment and refreshing restored the original import. | A successful save and an up-to-date terminal workspace are two separate checks. Live updates to the open terminal remain pending. |
| Create, edit and delete nextcode-sync-check.txt from the terminal | After refresh, Explorer showed the new file, the editor showed its updated text and the deleted file disappeared. | Verifies that terminal changes are reflected in the project when reopened. The temporary file was cleaned up. |

See [[Dockerfile - File]] and [[Temporary Docker Checklist]].

[[Docker Service Setup Flow]] · [[01-Project-Reference/Backend/Terminal-Service|Terminal service reference]]
