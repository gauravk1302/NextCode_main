# Dockerfile - Project

## 1. Build the image

`backend/services/project/Dockerfile`

```dockerfile
FROM node:22-alpine

WORKDIR /app/services/project

COPY services/project/package.json services/project/package-lock.json ./
RUN npm ci --omit=dev

COPY services/project ./

ENV NODE_ENV=production
USER node
EXPOSE 8002
CMD [ "node","index.js" ]
```

Like [[Dockerfile - File]], Project installs its own dependencies in one working directory. Run the commands in this note from the NextCode project root. The final build argument makes `backend` the source directory for `COPY`.

```powershell
docker build -f .\backend\services\project\Dockerfile -t nextcode-project .\backend
```

## 2. Connect the containers

Project-related settings from `backend/compose.gateway.yml`:

```yaml
services:
  project:
    image: nextcode-project
    env_file: ./services/project/.env
    networks:
      - nextcode

  gateway:
    environment:
      PROJECT_SERVICE: http://project:8002
    networks:
      - nextcode

networks:
  nextcode:
    external: true
    name: nextcode-net
```

Compose supplies Project's environment and attaches both containers to the existing network. The Gateway container can resolve the service name `project`.

## 3. Start and verify

```powershell
docker compose -f .\backend\compose.gateway.yml config --services
docker compose -f .\backend\compose.gateway.yml up -d project gateway
docker compose -f .\backend\compose.gateway.yml exec gateway node -e "fetch(process.env.PROJECT_SERVICE).then(async r => console.log(r.status, await r.text()))"
docker compose -f .\backend\compose.gateway.yml logs --tail 20 project
```

```mermaid
flowchart TD
    L["Laptop runs docker compose exec gateway"] --> G["Gateway container runs fetch"]
    G -->|"GET http://project:8002/"| P["Project container: getProjects"]
    P -->|"401: User ID is required"| G
    P -->|"Confirmed at startup"| M["MongoDB connected"]
```

- **HTTP check:** The direct request returned `401 {"success":false,"message":"User ID is required"}`. Express mounts the router before the greeting. Its `GET /` handler runs first and requires `x-user-id`. The response confirms container connectivity. A signed-in project-list request belongs to application testing.
- **Startup check:** The Project container logged `Project service started at 8002.` and `DB Connected.`.

[[Docker Service Setup Flow]] · [[01-Project-Reference/Backend/Project-Service|Project service reference]]