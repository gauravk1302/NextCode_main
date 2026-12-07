FROM node:22-alpine

WORKDIR /app/services/payment

COPY services/payment/package.json services/payment/package-lock.json ./
RUN npm ci --omit=dev

COPY services/payment ./

ENV NODE_ENV=production
USER node
EXPOSE 8006
CMD [ "node","index.js" ]