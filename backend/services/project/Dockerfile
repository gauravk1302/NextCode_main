FROM node:22-alpine

WORKDIR /app/services/project

COPY services/project/package.json services/project/package-lock.json ./
RUN npm ci --omit=dev

COPY services/project ./

ENV NODE_ENV=production
USER node
EXPOSE 8002
CMD [ "node","index.js" ]