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