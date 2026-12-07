# Docker service setup flow

Use this sequence for each backend service. Start in the NextCode project root.

```mermaid
flowchart TD
    A["Check entry point, port and imports"] --> B["Write Dockerfile and build image"]
    B --> C["Add service and network in Compose"]
    C --> D["Set service URL in Gateway"]
    D --> E["Validate Compose and start containers"]
    E --> F{"Expected response from service?"}
    F -->|Yes| G["Record result and tick checklist"]
    F -->|No| H["Check logs, URL, port and network"]
    H --> E
```

| Step | What to do |
| --- | --- |
| Write and build | Check the service note and imports. Copy the service and any shared modules it uses. Use `backend` as the build context. |
| Configure | In `backend/compose.gateway.yml`, add the image, env file and network `nextcode` to the service. That network maps to `nextcode-net`. Set Gateway's target to the Compose service name and internal port. |
| Run | Check `config --services`, then run `up -d` for the service and Gateway so both get the new settings. |
| Verify | From inside the Gateway container, request the service's greeting or health route using its configured URL. Record the observed HTTP status and body. Test protected laptop routes later with a valid session. |

### File service example

```powershell
docker build -f ./backend/services/file/Dockerfile -t nextcode-file ./backend
docker compose -f ./backend/compose.gateway.yml config --services
docker compose -f ./backend/compose.gateway.yml up -d file gateway
docker compose -f ./backend/compose.gateway.yml exec gateway node -e "fetch(process.env.FILE_SERVICE).then(async r => console.log(r.status, await r.text()))"
```

### Terminal example

```mermaid
flowchart TD
    D["Terminal Dockerfile"] -->|"docker build"| I["nextcode-terminal image"]
    I -->|"Compose supplies env and joins nextcode-net"| T["Terminal container"]
    G["Gateway container"] -->|"terminal:8004/health → 200"| T
    T -->|"file:8003 → 200"| F["File container"]
    T -->|"node-pty → PTY_OK"| B["Bash inside Terminal container"]
    L["Laptop browser"] -.->|"127.0.0.1:8004 · Socket.IO test pending"| T
```

## Build all eight application images with Compose

Previously, the six service images were built with separate `docker build` commands. Frontend and Gateway already had Compose build settings. The complete configuration below also gives Compose build instructions for Auth, Project, AI, Payment, Terminal and File.

| Setting | What it controls |
| --- | --- |
| `image` | The image name used for the container and the tag assigned to a local Compose build. |
| `build.context` | Files available to Dockerfile COPY instructions. For backend images, `.` resolves to the backend folder beside this Compose file. |
| `build.dockerfile` | The instructions Docker reads, relative to the build context. |
| `build: ../frontend` | Use the frontend folder and its default Dockerfile. |
| `networks` | Container connectivity at runtime. The existing Redis container is attached separately to the external network. |

### Complete backend/compose.gateway.yml

```yaml
services:
  auth:
    image: nextcode-auth
    build:
      context: .
      dockerfile: services/auth/Dockerfile
    env_file: ./services/auth/.env
    environment:
      REDIS_URL: redis://nextcode-redis:6379
    volumes:
      - ./services/auth/serviceAccountKey.json:/app/services/auth/serviceAccountKey.json:ro
    networks:
      - nextcode

  project:
    image: nextcode-project
    build:
      context: .
      dockerfile: services/project/Dockerfile
    env_file: ./services/project/.env
    networks:
      - nextcode

  ai:
    image: nextcode-ai
    build:
      context: .
      dockerfile: services/ai/Dockerfile
    env_file: ./services/ai/.env
    environment:
      FILE_SERVICE_URL: http://file:8003
      AUTH_SERVICE_URL: http://auth:8001
    networks:
      - nextcode

  frontend:
    image: nextcode-frontend
    build: ../frontend
    env_file: ../frontend/.env
    ports:
      - "5173:5173"
    networks:
      - nextcode

  gateway:
    image: nextcode-gateway
    build:
      context: .
      dockerfile: gateway/Dockerfile
    env_file: ./gateway/.env
    environment:
      REDIS_URL: redis://nextcode-redis:6379
      AUTH_SERVICE: http://auth:8001
      FILE_SERVICE: http://file:8003
      PROJECT_SERVICE: http://project:8002
      AI_SERVICE: http://ai:8005
      PAYMENT_SERVICE: http://payment:8006
      TERMINAL_SERVICE: http://terminal:8004
    ports:
      - "8000:8000"
    networks:
      - nextcode

  payment:
    image: nextcode-payment
    build:
      context: .
      dockerfile: services/payment/Dockerfile
    env_file: ./services/payment/.env
    environment:
      AUTH_SERVICE_URL: http://auth:8001
    networks:
      - nextcode

  terminal:
    image: nextcode-terminal
    build:
      context: .
      dockerfile: services/terminal/Dockerfile
    env_file: ./services/terminal/.env
    environment:
      FILE_SERVICE_URL: http://file:8003
    ports:
      - "127.0.0.1:8004:8004"
    networks:
      - nextcode

  file:
    image: nextcode-file
    build:
      context: .
      dockerfile: services/file/Dockerfile
    env_file: ./services/file/.env
    networks:
      - nextcode

networks:
  nextcode:
    external: true
    name: nextcode-net
```

### Run from the NextCode root

```powershell
docker compose -f ./backend/compose.gateway.yml config -q
docker compose -f ./backend/compose.gateway.yml up -d --build
docker compose -f ./backend/compose.gateway.yml ps -a
```

The first command validates the configuration. After it succeeds, the second builds and starts all eight application services. Check that each is running with the third command.

Laptop verification on 7 December 2026: Compose built all eight application images, and `ps -a` showed all eight containers Up. Redis runs separately on `nextcode-net`. For a single service, append its name to the second command.

[[Dockerfile - File]] · [[Dockerfile - Auth]] · [[Dockerfile - Gateway]] · [[Temporary Docker Checklist]]