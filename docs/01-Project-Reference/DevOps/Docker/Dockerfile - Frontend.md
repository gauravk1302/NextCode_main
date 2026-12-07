# Dockerfile - Frontend

## 1. Build the local development image

Save this as `frontend/Dockerfile`.

```dockerfile
FROM node:22-alpine

WORKDIR /app
RUN chown node:node /app

USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node . ./

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
```

Vite is a development dependency. The build context is the frontend folder. Its `.dockerignore` excludes `node_modules`, `dist`, `.env`, `.env.*` and `*.log`.

## 2. Add the frontend to Compose

Inside `services` in `backend/compose.gateway.yml`:

```yaml
  frontend:
    image: nextcode-frontend
    build: ../frontend
    env_file: ../frontend/.env
    ports:
      - "5173:5173"
    networks:
      - nextcode
```

Compose resolves the environment file relative to the backend folder. The network alias in this file points to the external Docker network `nextcode-net`.

## 3. Build, start and verify

From the NextCode root, stop the host Vite process if it occupies port 5173, then run:

```powershell
docker compose -f ./backend/compose.gateway.yml up -d --build frontend
docker compose -f ./backend/compose.gateway.yml logs --tail 20 frontend
```

Laptop browser → localhost:5173 → frontend container port 5173 → Vite. Vite reported ready in 798 ms and the user confirmed the page opened successfully.

With the containerized frontend open, the browser's project-by-ID request through the Gateway returned HTTP 200.

## 4. Why startup initially failed

Vite tried to write its temporary config under `/app` while running as the `node` user. The directory belonged to root, so startup failed with `EACCES`. Giving `node` ownership of the directory before installing dependencies and copying the app fixed startup after rebuilding and recreating the container.

[[Docker Service Setup Flow]] · [[Temporary Docker Checklist]]
