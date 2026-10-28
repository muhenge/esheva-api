FROM node:24-alpine AS development

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

FROM node:24-alpine AS production

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /usr/src/app

COPY package*.json ./

RUN apk add --no-cache python3 make g++ && \
    npm ci --omit=dev && \
    apk del python3 make g++

COPY --from=development /usr/src/app/dist ./dist

RUN mkdir -p /usr/src/app/uploads && chown -R node:node /usr/src/app

USER node

EXPOSE 8090

CMD ["sh", "-c", "npm run migration:run:prod && node dist/main"]
