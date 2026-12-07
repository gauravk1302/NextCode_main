FROM node:22-alpine

WORKDIR /app/services/ai

COPY services/ai/package.json services/ai/package-lock.json ./
RUN npm ci --omit=dev

COPY services/ai ./

ENV NODE_ENV=production
USER node
EXPOSE 8005
CMD [ "node","index.js" ]