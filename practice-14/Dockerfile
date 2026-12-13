FROM node:24-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
USER node
EXPOSE 5505
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s \
  CMD ["node", "src/probe.js"]
CMD ["node", "src/server.js"]
