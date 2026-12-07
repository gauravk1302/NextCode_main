FROM node:22-alpine

WORKDIR /app/services/terminal

COPY services/terminal/package.json services/terminal/package-lock.json ./

RUN apk add --no-cache bash \
    && apk add --no-cache --virtual .build-deps python3 make g++ \
    && npm ci --omit=dev \
    && apk del .build-deps

COPY services/terminal ./

ENV NODE_ENV=production
ENV SHELL=/bin/bash
USER node
EXPOSE 8004
CMD [ "node","index.js" ]