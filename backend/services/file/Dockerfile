FROM node:22-alpine

WORKDIR /app/services/file

COPY services/file/package.json services/file/package-lock.json ./
RUN npm ci --omit=dev

COPY services/file ./

ENV NODE_ENV=production
USER node
EXPOSE 8003
CMD [ "node","index.js" ]