# Dockerfile - Payment

## 1. Build the image

`backend/services/payment/Dockerfile`

```dockerfile
FROM node:22-alpine

WORKDIR /app/services/payment

COPY services/payment/package.json services/payment/package-lock.json ./
RUN npm ci --omit=dev

COPY services/payment ./

ENV NODE_ENV=production
USER node
EXPOSE 8006
CMD [ "node","index.js" ]
```

Payment installs its own dependencies, including the Razorpay SDK. Run from the NextCode project root so the final argument gives Docker the backend build context.

```powershell
docker build -f ./backend/services/payment/Dockerfile -t nextcode-payment ./backend
```

## 2. Configure the network

Payment-related excerpt from `backend/compose.gateway.yml`:

```yaml
services:
  payment:
    image: nextcode-payment
    env_file: ./services/payment/.env
    environment:
      AUTH_SERVICE_URL: http://auth:8001
    networks:
      - nextcode

  gateway:
    environment:
      PAYMENT_SERVICE: http://payment:8006
    networks:
      - nextcode

networks:
  nextcode:
    external: true
    name: nextcode-net
```

The Gateway reads `PAYMENT_SERVICE`. The Payment container reads `AUTH_SERVICE_URL` to reach Auth when granting credits. Compose loads Payment's database and Razorpay settings from its environment file.

## 3. Start and verify

```powershell
docker compose -f ./backend/compose.gateway.yml config --services
docker compose -f ./backend/compose.gateway.yml up -d payment gateway
docker compose -f ./backend/compose.gateway.yml exec gateway node -e "fetch(process.env.PAYMENT_SERVICE).then(async r => console.log(r.status, await r.text()))"
docker compose -f ./backend/compose.gateway.yml exec payment node -e "fetch(process.env.AUTH_SERVICE_URL).then(async r => console.log(r.status, await r.text()))"
docker compose -f ./backend/compose.gateway.yml logs --tail 20 payment
```

```mermaid
flowchart TD
    G["Gateway container"] -->|"GET payment:8006"| P["Payment container"]
    P -->|"GET auth:8001"| A["Auth container"]
    P -->|"Startup connection"| M["MongoDB"]
```

| Check | Observed result |
| --- | --- |
| Gateway container → Payment greeting | HTTP 200, `Hello from payment service.` |
| Payment container → Auth greeting | HTTP 200, `Hello from Auth.` |
| Payment startup and database | `Payment service started at 8006.` and `DB connected.` |

## 4. Why we tested a Pro checkout

The greeting checks above establish that the containers can reach each other. A checkout exercises the work they must do together when a user buys credits.

```mermaid
flowchart TD
    B["Laptop browser"] -->|"Pro order and verification"| G["Gateway container"]
    G --> P["Payment container"]
    B -->|"₹299 test checkout"| R["Razorpay demo bank"]
    P -->|"Save paid order"| M["MongoDB"]
    P -->|"Grant 500 credits"| A["Auth container"]
```

| What we checked | Result | Why it matters |
| --- | --- | --- |
| Checkout amount and receipt | The Pro plan showed ₹299 and the demo bank reported success for ₹299. | Confirms the order used the price shown to the user. |
| Application record | Looking up the exact receipt payment ID in MongoDB returned `pro`, `500` credits and `paid`. | Connects the successful receipt to the specific order NextCode recorded. Another order can still show `created`. |
| User balance | The dashboard went from 580 to 1,080 credits and still showed 1,080 after refresh. | Confirms the user received the expected 500 credits from this checkout and could see the updated balance after reloading. |

This was one successful test-mode checkout. Repeat callbacks and failed payments are separate cases. See [[Temporary Docker Checklist]].

[[Docker Service Setup Flow]] · [[01-Project-Reference/Backend/Payment-Service|Payment service reference]]
