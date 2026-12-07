# Firebase

> Source reviewed on GitHub `main`. Runtime behavior, deployment, and unpushed local changes were not verified.

## Actual usage

`frontend/src/utils/firebase.js` initializes the Firebase client, exports `getAuth(app)` and a `GoogleAuthProvider`, and reads `VITE_FIREBASE_API_KEY`. `frontend/src/pages/Login.jsx` and Dashboard call `signInWithPopup` and `getIdToken`. The browser sends the resulting ID token to the NextCode login endpoint.

`backend/services/auth/config/firebase.js` initializes Firebase Admin from a service-account JSON import. The Auth login controller calls `getAuth(app).verifyIdToken()`, finds a MongoDB user by Firebase UID or creates one from the decoded claims, then starts a Redis-backed NextCode session. Later protected gateway requests use the NextCode session cookie.

```mermaid
sequenceDiagram
    participant B as Browser
    participant F as Firebase Auth
    participant A as Auth Service via gateway
    participant R as Redis
    B->>F: Open Google popup
    F-->>B: Firebase ID token
    B->>A: POST login
    A->>F: Verify ID token
    Note over A: Find or create user in MongoDB
    A->>R: Store NextCode session
    A-->>B: Set session cookie and return user
```

## Security and verification

Browser Firebase configuration and server service-account credentials have different roles. The server uses the JSON credential import for Admin initialization. Inspecting runtime credential provisioning was outside this review. Token verification failures follow Auth’s generic login error path. Browser origin rules, token revocation checks beyond the invoked verifier, and live Google sign-in were not exercised.

## Related notes

[[Auth-Service]] · [[API-Gateway]] · [[Frontend]] · [[Redis]] · [[MongoDB]]

## GitHub source

- [frontend/src/utils/firebase.js](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/utils/firebase.js)
- [frontend/src/pages/Login.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Login.jsx)
- [frontend/src/pages/Dashboard.jsx](https://github.com/gauravk1302/NextCode_main/blob/main/frontend/src/pages/Dashboard.jsx)
- [backend/services/auth/config/firebase.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/config/firebase.js)
- [backend/services/auth/controllers/auth.controller.js](https://github.com/gauravk1302/NextCode_main/blob/main/backend/services/auth/controllers/auth.controller.js)
