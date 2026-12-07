# Dockerfile - Auth

## 1. Build the Auth image

`backend/services/auth/Dockerfile`

```dockerfile
FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

WORKDIR /app/services/auth
COPY services/auth/package.json services/auth/package-lock.json ./
RUN npm ci --omit=dev

COPY shared /app/shared
COPY services/auth ./

ENV NODE_ENV=production
USER node
EXPOSE 8001
CMD [ "node","index.js" ]
```

Run from the NextCode project root:

```powershell
docker build -f .\backend\services\auth\Dockerfile -t nextcode-auth .\backend
```

The final argument makes `backend` the build context. Docker can therefore copy both `services/auth` and `shared`. The two install steps put backend dependencies in `/app/node_modules` and Auth dependencies in `/app/services/auth/node_modules`. The directory layout preserves the controller's relative import of the shared Redis client.

### Why the first build failed

The second `npm ci --omit=dev` stopped at step 7/9. npm reported missing lock entries for `gcp-metadata@7.0.1`, `gaxios@7.3.1` and `node-fetch@3.3.2`. A package can already appear elsewhere in the lock file while still being missing where a dependency needs it. We updated the Auth lock file using the same Node image as the build, then checked it with a dry run:

```powershell
$auth = (Resolve-Path .\backend\services\auth).Path
docker run --rm `
  --mount "type=bind,source=$auth\package.json,target=/work/package.json,readonly" `
  --mount "type=bind,source=$auth\package-lock.json,target=/work/package-lock.json" `
  -w /work node:22-alpine sh -c "npm install --package-lock-only --ignore-scripts --no-audit --no-fund && npm ci --omit=dev --dry-run --no-audit --no-fund"
```

The writable mount saved the lock file back to the project. The dry run accepted the dependencies. The subsequent image build exited with code 0.

## 2. Configure Auth and Gateway

`backend/compose.gateway.yml`

```yaml
services:
  auth:
    image: nextcode-auth
    env_file: ./services/auth/.env
    environment:
      REDIS_URL: redis://nextcode-redis:6379
    volumes:
      - ./services/auth/serviceAccountKey.json:/app/services/auth/serviceAccountKey.json:ro
    networks:
      - nextcode

  gateway:
    image: nextcode-gateway
    env_file: ./gateway/.env
    environment:
      REDIS_URL: redis://nextcode-redis:6379
      AUTH_SERVICE: http://auth:8001
    ports:
      - "8000:8000"
    networks:
      - nextcode

networks:
  nextcode:
    external: true
    name: nextcode-net
```

- **Auth environment.** Compose supplies Auth's environment from its own file, including port 8001. Both services receive the address of the existing Redis container and join the existing network `nextcode-net`.
- **Firebase key.** Auth's Firebase module imports `../serviceAccountKey.json`. The key is excluded from the image. Starting Auth without the file at the expected path produces `ERR_MODULE_NOT_FOUND`. The bind mount provides the laptop file at that path when the container runs. The suffix `:ro` gives the container read-only access.
- **Gateway address.** Compose overrides the Gateway environment file's `AUTH_SERVICE=http://localhost:8001` with `http://auth:8001`. Docker resolves the service name `auth` on the shared network. The laptop reaches Gateway on published port 8000. Gateway reaches Auth on its internal port 8001.

## 3. Start the services

From the project root, with Docker running and the existing Redis container attached to `nextcode-net`:

```powershell
docker start nextcode-redis
docker compose -f .\backend\compose.gateway.yml up -d auth gateway
```

After editing only Gateway's runtime environment, apply the change with `docker compose -f .\backend\compose.gateway.yml up -d gateway`. Compose recreates Gateway when its configuration has changed.

## 4. Laptop → Gateway container → Auth container

**Laptop `localhost:8000/api/auth` → Gateway → `http://auth:8001/` → Auth ka jawab `Hello from Auth.`**

```mermaid
flowchart TD
    L["Laptop"] -->|"localhost:8000/api/auth"| G["Gateway container"]
    G -->|"Old target: localhost:8001"| X["Gateway's own port 8001"]
    X -->|"500 Internal Server Error"| L
    G -->|"http://auth:8001/ over nextcode-net"| A["Auth container"]
    A -->|"Hello from Auth."| G
    G -->|"200 OK + response body"| L
```

Inside Gateway, `localhost` points to the Gateway container itself. Setting `AUTH_SERVICE=http://auth:8001` directs the proxy to the Auth container.

## 5. Verify each connection

| Check | Command from project root | Observed result |
| --- | --- | --- |
| Auth process can create a Redis client | `docker compose -f .\backend\compose.gateway.yml exec auth node --input-type=module -e "import redis from '../../shared/redis/redis.js'; console.log(await redis.ping()); await redis.quit();"` | PONG |
| Gateway container can reach Auth directly | `docker compose -f .\backend\compose.gateway.yml exec gateway node -e "fetch('http://auth:8001/').then(async r => console.log(r.status, await r.text()))"` | 200, Hello from Auth. |
| Laptop request passes through the Gateway proxy | `curl.exe -i http://localhost:8000/api/auth` | 200 OK, Hello from Auth. |

The Redis test starts a separate Node process in the Auth container. The HTTP tests exercise the running Auth home route. This completes the Auth image and container networking checks. Login, MongoDB operations and Redis session creation belong to later application testing.

## Related notes

[[01-Project-Reference/DevOps/Docker/Dockerfile - Gateway|Gateway Docker setup]] · [[01-Project-Reference/Backend/Auth-Service|Auth Service]]
