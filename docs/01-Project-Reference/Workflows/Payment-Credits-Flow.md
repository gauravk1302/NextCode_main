# Payment and Credits Flow

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Purchase and credit grant

1. Plans sends the selected plan to `POST /api/payment/create-order`. Gateway derives the caller from the session. Payment resolves plan price and credits on the server, creates a Razorpay order, and stores a `created` record.
2. Browser Checkout uses the response’s order and public key identifier. Plans submits the returned order ID, payment ID, and signature to `POST /api/payment/verify`.
3. Payment scopes verification to the caller’s stored order. It compares HMAC-SHA256 of the order and payment IDs joined by a pipe to the submitted signature. A mismatch saves `failed` and returns an error.
4. On a matching signature, Payment saves `paid` and calls Auth `POST /credits/add`. Auth saves the user’s balance and plan in MongoDB and refreshes the Redis session payload. The AI debit path instead uses Auth’s conditional decrement before SSE.

```mermaid
flowchart TD
    Order["Create provider order and local payment"] --> Checkout["Browser checkout result"]
    Checkout --> Verify{"Signature matches caller order?"}
    Verify -->|"No"| Failed["Save failed status"]
    Verify -->|"Yes"| Paid["Save paid status"]
    Paid --> Auth["Call Auth credit addition"]
    Auth --> DB["Update MongoDB user"]
    DB --> Redis["Refresh Redis session"]
```

## Retry and trust boundaries

A sequential retry sees `paid` and returns the existing grant without calling Auth again. If the credit call failed after `paid` was saved, that branch can skip the missing grant. Concurrent credit changes and cross-service atomicity remain unverified. The gateway’s Auth mount and Auth credit routes attach no caller-authentication middleware in the reviewed path. No real payment or runtime retry was performed.

[[Payment-Service]] · [[Razorpay]] · [[Auth-Service]] · [[Redis]] · [[AI-Agent-Execution-Flow]]

## GitHub source

- [frontend/src/components/Plans.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Plans.jsx)
- [frontend/src/features/payment.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/payment.js)
- [backend/services/payment/controllers/payment.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/controllers/payment.controller.js)
- [backend/services/payment/utils/updateCredits.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/utils/updateCredits.js)
- [backend/services/auth/controllers/auth.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js)
- [backend/services/auth/routes/auth.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/routes/auth.route.js)
