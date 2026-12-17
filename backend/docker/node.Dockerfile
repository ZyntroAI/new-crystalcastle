
# docker/node.Dockerfile

FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./

RUN npm ci --omit=dev \
    && npm cache clean --force

COPY server.js ./
COPY src ./src

USER node

EXPOSE 3000

CMD ["node", "server.js"]
