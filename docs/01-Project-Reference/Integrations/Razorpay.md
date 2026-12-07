# Razorpay

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Source usage and configuration

`frontend/index.html` loads the Checkout script. `frontend/src/components/Plans.jsx` invokes `window.Razorpay` using order data from the backend. `frontend/src/features/payment.js` calls order creation and verification through the credentialed gateway client.

`backend/services/payment/config/razorpay.js` initializes the SDK with `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Payment controller selects amount, currency and credits on the server. It returns the public checkout key identifier and order details to the browser. It retains the signing secret server-side.

```mermaid
sequenceDiagram
    participant B as Plans page
    participant P as Payment Service via gateway
    participant R as Razorpay
    participant A as Auth Service
    B->>P: Create order for selected plan
    P->>R: Create provider order
    R-->>P: Order ID and amount
    P-->>B: Order and checkout key ID
    B->>R: Open Checkout
    R-->>B: Checkout result
    B->>P: Submit result for verification
    Note over P: Match caller-owned order and verify HMAC
    P->>A: Add plan credits after saving paid status
    P-->>B: Verification result
```

## Security and verification

HMAC-SHA256 covers the order ID, pipe separator, and payment ID. Payment queries the stored order by provider order ID and caller ID. The reviewed routes contain order creation and client-result verification. They contain no webhook handler. Payment status and credit addition are separate writes, so a failure after marking paid can leave the credit grant unapplied. Provider mode, live transactions and concurrent retry behavior were not tested.

## Related notes

[[Payment-Service]] · [[Auth-Service]] · [[MongoDB]] · [[Frontend]]

## GitHub source

- [frontend/index.html](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/index.html)
- [frontend/src/components/Plans.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/components/Plans.jsx)
- [frontend/src/features/payment.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/features/payment.js)
- [backend/services/payment/config/razorpay.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/config/razorpay.js)
- [backend/services/payment/controllers/payment.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/controllers/payment.controller.js)
- [backend/services/payment/routes/payment.route.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/payment/routes/payment.route.js)
