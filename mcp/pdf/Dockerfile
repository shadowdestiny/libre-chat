FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY tsconfig.json ./
COPY src ./src
COPY assets ./assets
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
ENV MCP_PDF_DATA_DIR=/data/pdfs
RUN mkdir -p /data/pdfs && chown -R node:node /data/pdfs
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/assets ./assets
VOLUME ["/data/pdfs"]
EXPOSE 3200
USER node
CMD ["node", "dist/server.js"]
