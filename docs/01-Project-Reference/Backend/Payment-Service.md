# Payment Service

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Responsibilities and source

The Express service in `backend/services/payment/` creates a Razorpay order for a server-defined plan, verifies the submitted checkout signature, persists payment status, and asks Auth Service to add credits.

| File | Role |
| --- | --- |
| `index.js` and `config/db.js` | JSON parsing, router mounting, `PORT` listener, Mongoose connection using `MONGODB_URI`. |
| `routes/payment.route.js` | Maps order creation and verification. |
| `controllers/payment.controller.js` | Resolves plans, calls Razorpay, validates order ownership and signatures, and advances payment status. |
| `models/payment.model.js` | Stores user, plan, amount, credits, currency and provider IDs. Order ID is unique; status is `created`, `paid`, or `failed`. |
| `config/razorpay.js` | Creates the SDK client from `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. |
| `utils/updateCredits.js` | Calls Auth over HTTP through `AUTH_SERVICE_URL` and throws on non-success responses. |

## HTTP API

The gateway protects `/api/payment` and supplies `x-user-id`. Payment controllers return `401` when that header is absent. The service router adds no independent authentication middleware.

| Method and path | Processing | Response |
| --- | --- | --- |
| `GET /` | Greeting. | `200` with `message`. |
| `POST /create-order` | Read `plan`, resolve its server-defined INR amount and credit grant, create the provider order, and insert `created` record. | `201` with `success`, `order`, `plan`, and public checkout `keyId`. `400` for an invalid plan. |
| `POST /verify` | Require `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`. Look up order ID and caller. Check HMAC-SHA256 of order ID, pipe separator, and payment ID. | `200` with success, plan, and credits after Auth succeeds. Already-paid orders return `200` with existing grant. `400` for missing fields or bad signature, `404` for a missing caller-owned order. |

Invalid signatures set payment status to `failed`. Valid signatures save `paid` and the provider payment ID before posting `userId`, `plan`, and `credits` to Auth `POST /credits/add`. Provider, storage, and downstream exceptions return `500` with the error message.

```mermaid
flowchart TD
    UI["Plans and Checkout"] --> Gateway["API Gateway"]
    Gateway --> Payment["Payment Service"]
    Payment -->|"Create order"| Provider["Razorpay"]
    Payment -->|"Persist status"| DB["MongoDB"]
    Payment -->|"Add credits over HTTP"| Auth["Auth Service"]
```

```mermaid
sequenceDiagram
    participant B as Browser via gateway
    participant P as Payment Service
    participant R as Razorpay
    participant M as MongoDB
    participant A as Auth Service
    B->>P: POST create-order with plan
    P->>R: Create order
    R-->>P: Provider order
    P->>M: Insert created record
    P-->>B: 201 with checkout data
    B->>R: Open Checkout
    B->>P: POST verify with checkout result
    P->>M: Find caller-owned order
    alt Valid signature and unpaid record
        P->>M: Save paid status
        P->>A: POST credits/add
        A-->>P: Balance updated or error
    else Invalid signature
        P->>M: Save failed status
    end
    P-->>B: Verification result
```

## Limitations

The already-paid branch avoids reprocessing a sequential retry after success, but it also bypasses the Auth call if the first credit grant failed after status was saved. Signature verification and state updates are application-level operations, and the code shown contains no atomic guard spanning simultaneous requests and no webhook route. The provider order can exist even if inserting the Payment record fails. Live checkout, concurrency, and retry behavior were not tested.

## Related notes

[[API-Gateway]] · [[Auth-Service]] · [[MongoDB]] · [[Frontend]] · [[Features]]

## GitHub source

- [backend/services/payment/index.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/index.js)
- [backend/services/payment/routes/payment.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/routes/payment.route.js)
- [backend/services/payment/controllers/payment.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/controllers/payment.controller.js)
- [backend/services/payment/models/payment.model.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/models/payment.model.js)
- [backend/services/payment/config/razorpay.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/config/razorpay.js)
- [backend/services/payment/utils/updateCredits.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/utils/updateCredits.js)
- [frontend/src/components/Plans.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Plans.jsx)
