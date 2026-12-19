## Stage 1 - Builder
FROM node:22.24.0-alpine3.25 AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

WORKDIR /app/services/auth

COPY services/auth/package.json services/auth/package-lock.json ./
RUN npm ci --omit=dev


## Stage 2 - Runtime
FROM alpine:3.25 AS runtime

RUN apk add --no-cache 'busybox>=1.38.0-r12' 'busybox-binsh>=1.38.0-r12' 'ssl_client>=1.38.0-r12' libstdc++ libatomic ca-certificates dumb-init \
    && addgroup -g 1000 node \
    && adduser -D -u 1000 -G node node

COPY --from=builder /usr/local/bin/node /usr/local/bin/node

COPY --from=builder /app /app

COPY shared /app/shared

WORKDIR /app/services/auth

COPY services/auth ./

ENV NODE_ENV=production

USER node

RUN node --version && node --check index.js \
    && node -e "require('bcrypt')"

EXPOSE 8001

ENTRYPOINT ["dumb-init", "--"]

CMD ["node", "index.js"]