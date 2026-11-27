FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/var/data UPLOADS_DIR=/var/data/uploads PORT=3001
COPY --from=build /app ./
EXPOSE 3001
# Monte um volume persistente em /var/data
CMD ["node", "server/index.js"]
