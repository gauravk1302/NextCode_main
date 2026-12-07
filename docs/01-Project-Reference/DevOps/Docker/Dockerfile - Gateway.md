# Dockerfile - Gateway

## 1. Gateway Dockerfile

Source: `backend/gateway/Dockerfile`

```dockerfile
FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

WORKDIR /app/gateway
COPY gateway/package.json gateway/package-lock.json ./
RUN npm ci --omit=dev

COPY shared /app/shared
COPY gateway ./

ENV NODE_ENV=production
USER node
EXPOSE 8000
CMD [ "node", "index.js" ]
```

| Instruction | What it does |
| --- | --- |
| `FROM node:22-alpine` | Starts with Node.js 22 on Alpine Linux. |
| `WORKDIR /app` | Sets the current directory inside the image to `/app`. |
| `COPY package.json package-lock.json ./` | Copies the package files from the build context (`backend/`) into `/app/`. Here, `./` means `/app/`. |
| `RUN npm ci --omit=dev` | Installs the locked production dependencies under `/app/node_modules`. Shared code can resolve packages from this directory. |
| `WORKDIR /app/gateway` | Changes the current directory. From here, `./` means `/app/gateway/`. |
| `COPY gateway/package.json gateway/package-lock.json ./` | Copies the gateway’s own package files into that directory. |
| `RUN npm ci --omit=dev` | Installs the gateway’s production dependencies under `/app/gateway/node_modules`. |
| `COPY shared /app/shared` | Includes the shared code, including the Redis client, in the image. |
| `COPY gateway ./` | Copies the gateway application into `/app/gateway/`. |
| `ENV NODE_ENV=production` | Sets the default Node.js environment to production. |
| `USER node` | Runs the application as the built-in, unprivileged `node` user. |
| `EXPOSE 8000` | Documents the gateway’s container port. Compose publishes it on Windows. |
| `CMD [ "node", "index.js" ]` | Starts `node index.js` from `/app/gateway` when the container starts. |

Build from the NextCode project root. The final argument supplies `backend/` as the build context so Docker can copy both `gateway/` and `shared/`.

```powershell
docker build -f backend/gateway/Dockerfile -t nextcode-gateway ./backend
```

## 2. Prepare the shared network (one-time setup)

The existing setup already has this network and Redis attachment. These were the original setup commands:

```powershell
docker network create nextcode-net
docker network connect nextcode-net nextcode-redis
```

## 3. Configure Gateway in Compose

`backend/compose.gateway.yml`

```yaml
services:
  gateway:
    image: nextcode-gateway
    build:
      context: .
      dockerfile: gateway/Dockerfile
    env_file: ./gateway/.env
    environment:
      REDIS_URL: redis://nextcode-redis:6379
    ports:
      - "8000:8000"
    networks:
      - nextcode
networks:
  nextcode:
    external: true
    name: nextcode-net
```

In `compose.gateway.yml`, Gateway lists the network as `nextcode`. The setting `name: nextcode-net` supplies its actual Docker name. With `external: true`, Compose attaches Gateway to that existing network when it starts.

## 4. Start Redis and Gateway

During migration, the old Gateway was stopped to free laptop port `8000`. For the current setup, run these commands from the NextCode project root:

```powershell
docker start nextcode-redis
docker compose -f .\backend\compose.gateway.yml up -d --build gateway
```

## 5. Follow the request and verify connectivity

Gateway and Auth each create their own Redis client when their Node.js process loads the shared module. Both clients can use the same Redis server. Gateway connectivity is verified locally. Auth will use this Docker address once configured on `nextcode-net`.

```mermaid
flowchart TD
    S["Shared module: new Redis(redisUrl)"]
    S -->|"Imported by auth.controller.js"| A["Auth process creates its client"]
    S -->|"Imported by protect.js"| G["Gateway process creates its client"]
    A -->|"1. Login writes session with SET"| R["nextcode-redis:6379"]
    G -->|"2. Protected request reads session with GET"| R
```

GitHub source: [Shared Redis client](https://github.com/gauravk1302/NextCode_main/blob/main/backend/shared/redis/redis.js) · [Auth controller](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js) · [Gateway middleware](https://github.com/gauravk1302/NextCode_main/blob/main/backend/gateway/middleware/protect.js)

```mermaid
flowchart TD
    M["Manual: docker network connect"] -->|"Attaches to nextcode-net"| R["Redis container: nextcode-redis"]
    C["Compose: up -d"] -->|"Attaches to nextcode-net"| G["Gateway container"]
    B["Browser: localhost:8000"] -->|"Published port 8000:8000"| G
    G -->|"Home route"| H["Hello from gateway"]
    G -->|"Protected request with session cookie"| P["protect.js reads the session using the shared Redis client"]
    P -->|"GET over nextcode-net on port 6379"| R
    R -->|"Session lookup result"| P
```

**How the connection opens.** At startup, the client reads `REDIS_URL=redis://nextcode-redis:6379`. Docker resolves the container name on the shared network. Gateway then uses that connection for session lookups. The browser check returned `Hello from gateway`, and the Gateway logs showed `Redis Ready.`.

The Gateway-to-Redis `PING` check returned `+PONG`.

**Production scope.** Direct communication over a Docker network is suitable for a single-server deployment. These checks confirm local Gateway connectivity. They do not establish production readiness for Redis access controls, recovery or availability.

## Background — earlier setup on the laptop

```mermaid
flowchart TD
    B["Browser opens localhost:8000"] -->|"Laptop 8000 to container 8000"| G["Gateway"]
    G -->|"Shared Redis client"| A{"Which address did Gateway use?"}
    A -->|"First attempt: 127.0.0.1:6380"| F["Reached Gateway itself: connection refused"]
    A -->|"Working setup: host.docker.internal:6380"| H["Laptop port 6380"]
    H -->|"Docker forwarded the connection"| R["Redis container on port 6379"]
```

## Related notes

[[01-Project-Reference/Backend/API-Gateway|API Gateway]] · [[01-Project-Reference/Integrations/Redis|Redis]] · [[01-Project-Reference/Infrastructure|Infrastructure]]
