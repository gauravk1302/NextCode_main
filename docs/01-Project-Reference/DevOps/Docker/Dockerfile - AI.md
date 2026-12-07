# Dockerfile - AI

## 1. Build the AI image

`backend/services/ai/Dockerfile`

```dockerfile
FROM node:22-alpine

WORKDIR /app/services/ai

COPY services/ai/package.json services/ai/package-lock.json ./
RUN npm ci --omit=dev

COPY services/ai ./

ENV NODE_ENV=production
USER node
EXPOSE 8005
CMD [ "node","index.js" ]
```

Run from the NextCode project root. The build context is `backend`. The image includes the AI service's graph, tools and configuration modules. Compose supplies the runtime environment.

```powershell
docker build -f ./backend/services/ai/Dockerfile -t nextcode-ai ./backend
```

## 2. Connect the containers

Relevant excerpt from `backend/compose.gateway.yml`:

```yaml
services:
  ai:
    image: nextcode-ai
    env_file: ./services/ai/.env
    environment:
      FILE_SERVICE_URL: http://file:8003
      AUTH_SERVICE_URL: http://auth:8001
    networks:
      - nextcode

  gateway:
    environment:
      AI_SERVICE: http://ai:8005
    networks:
      - nextcode

networks:
  nextcode:
    external: true
    name: nextcode-net
```

```powershell
docker compose -f ./backend/compose.gateway.yml config --services
docker compose -f ./backend/compose.gateway.yml up -d ai gateway
```

## 3. Verify connectivity

```mermaid
flowchart TD
    G["Gateway container"] -->|"GET ai:8005"| A["AI container"]
    A -->|"GET file:8003"| F["File container"]
    A -->|"GET auth:8001"| H["Auth container"]
    A -->|"Startup connection"| M["MongoDB"]
```

From laptop PowerShell, run the HTTP checks inside the named containers:

```powershell
docker compose -f ./backend/compose.gateway.yml exec gateway node -e "fetch(process.env.AI_SERVICE).then(async r => console.log(r.status, await r.text()))"
docker compose -f ./backend/compose.gateway.yml exec ai node -e "for (const key of ['FILE_SERVICE_URL', 'AUTH_SERVICE_URL']) { const r = await fetch(process.env[key]); console.log(key, r.status, await r.text()); }"
docker compose -f ./backend/compose.gateway.yml logs --tail 20 ai
```

| Check | Verified result |
| --- | --- |
| Gateway container → AI container | HTTP 200, `Hello from ai service.` |
| AI container → File container | HTTP 200, `Hello from file Service` |
| AI container → Auth container | HTTP 200, `Hello from Auth.` |
| AI startup and MongoDB | `AI started at 8005.` and `DB connected.` |

## 4. Signed-in AI tests in the React project

| Test | Observed result | Why we checked |
| --- | --- | --- |
| Ask what a React component is | The browser showed “AI is working…” followed by the complete answer. | Confirms the user receives a reply. Incremental text display remains unverified. |
| Compare credits for that chat request | The dashboard balance went from 620 to 610, matching the configured charge of 10. | Checks what the user was charged for that request. |
| Ask AI to create ai-check.txt with one exact line | Explorer showed the file. After refresh, reopening it showed `Hello from NextCode AI`. The temporary file was then removed. | Checks that the AI action produced a saved project file with the requested content. |

See [[Dockerfile - File]] and [[Temporary Docker Checklist]].

[[Docker Service Setup Flow]] · [[01-Project-Reference/Backend/AI-Service|AI service reference]]