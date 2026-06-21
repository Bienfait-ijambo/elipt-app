# ============================================================
# AuthService Dockerfile
# ============================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy manifests and install dependencies
COPY package.json package-lock.json* ./
RUN npm install

# Copy source and build
COPY . .
RUN npm run build

# -----------------------------------------------------------
# Production image
# -----------------------------------------------------------
FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

EXPOSE 3001 50051

CMD ["node", "dist/main.js"]