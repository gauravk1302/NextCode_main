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