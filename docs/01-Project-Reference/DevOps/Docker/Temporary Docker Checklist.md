# Temporary Docker checklist

## 1. Completed on the laptop

- [x] Build the Gateway image and run the Gateway container with Compose.
- [x] Attach Gateway and the existing Redis container to `nextcode-net`. Verify Gateway → Redis with `PING`.
- [x] Build the Auth image with shared code. Fix the Auth lock file and verify the build exits with code 0.
- [x] Start the Auth container on the same network. Supply its environment and mount the Firebase key read-only.
- [x] Verify Auth container → Redis container (`PONG`) and Gateway container → Auth container (`200`).
- [x] Set Gateway's `AUTH_SERVICE=http://auth:8001`. Verify laptop → Gateway container → Auth container → laptop (`200 OK`, `Hello from Auth.`).

- [x] [[Dockerfile - File|File service]] image built and Gateway container → File container verified (HTTP 200).

- [x] Verify File container startup on port 8003 and MongoDB connection (`DB Connected.`).

- [x] [[Dockerfile - Project|Project service]] started on port 8002. Gateway container reached the Project container (401 without user ID), and Project logged `DB Connected.`.

- [x] [[Dockerfile - AI|AI service]] built and started on port 8005. Gateway → AI, AI → File and AI → Auth returned HTTP 200. AI connected to MongoDB.

- [x] [[Dockerfile - Payment|Payment service]] started on port 8006. Gateway → Payment and Payment → Auth returned HTTP 200. Payment connected to MongoDB.

- [x] [[Dockerfile - Terminal|Terminal service]] built and started. Gateway → Terminal health and Terminal → File greeting returned HTTP 200. Bash through node-pty returned PTY_OK.

- [x] [[Dockerfile - Frontend|Frontend]] development image rebuilt after fixing Vite write permissions. Vite started in the container and the page opened from the laptop on port 5173.

- [x] Combined Compose build and startup verified on the laptop. `up -d --build` built all eight application images, and `ps -a` showed frontend, gateway, auth, project, file, ai, payment and terminal all Up. See [[Docker Service Setup Flow]].

## 2. Next Docker work

- [x] Correct File Dockerfile casing to `NODE_ENV=production`. File greeting confirmed again after the correction.

Tick each service after its image builds, its container starts and its intended network route responds.


See [[Docker Service Setup Flow]]. For each service, check its entry point, port, shared imports, environment and runtime files. Write its Dockerfile, build the image and add the service to Compose on `nextcode-net`. Set the Gateway target to the service name and internal port. Check startup logs, test a suitable route and record the reviewed steps in its DevOps/Docker note.

## 3. Application testing later

- [x] Opened the React project's browser terminal and read `App.jsx` with `head -n 1 App.jsx`.
- [x] Editor → Terminal container after refresh. Saving returned HTTP 200. After a page refresh, the terminal showed the saved comment. Removing the comment, saving and refreshing restored `import React from 'react';`.
- [x] Terminal container → browser editor after refresh. Created `nextcode-sync-check.txt` in the terminal, refreshed the page and opened it in Explorer. The editor displayed `NextCode sync test`.
- [x] Updated the existing `nextcode-sync-check.txt` in the Terminal container. After refreshing the browser and reopening the file, the editor displayed `NextCode sync updated`.
- [x] Deleted `nextcode-sync-check.txt` from the Terminal container. After refreshing the browser, the file was gone from Explorer.

- [x] Pro test order showed ₹299 in Razorpay checkout, matching the selected plan.
- [x] Razorpay demo-bank Netbanking checkout displayed Payment Successful for ₹299.
- [x] Verified the successful Pro checkout against MongoDB using the corrected receipt payment ID. The record showed `plan: pro`, `credits: 500`, `status: paid`. The dashboard still showed 1,080 credits after refresh.
- [x] Dashboard balance went from 580 to 1,080 after this test checkout, matching one 500-credit Pro grant.

- [x] Signed-in AI chat returned a complete reply in the React project. Starting balance was 620 credits.
- [x] AI created `ai-check.txt` in the React project. After a browser refresh, reopening it in Explorer showed `Hello from NextCode AI`.
- [x] AI credit deduction for one chat request matched the configured 10 credits. Dashboard balance before and after refresh: 620 → 610.

- [x] Send a real Firebase login through laptop → Gateway container → Auth container.
- [ ] Verify MongoDB access during login. Confirm Auth finds the existing test user or creates the expected record for a new test user.
- [ ] Verify Redis session creation. Confirm Auth writes the session and user-to-session keys with an expiry in `nextcode-redis`.
- [x] Confirm the client receives the session cookie and a protected request succeeds through Gateway using that session.

The next CI phase is tracked in [[Jenkins Checklist]].

## 4. Application improvements for later

- [ ] Editor → already-open Terminal container without refresh. The terminal still showed the previous comment after the latest save.
- [ ] Verify incremental text in the browser. During this test the UI showed `AI is working...`, then displayed the entire reply at once.

## 5. Wrap up

- [ ] Review the service notes and test results, then remove this temporary checklist when approved.

[[Dockerfile - Gateway]] · [[Dockerfile - Auth]]
