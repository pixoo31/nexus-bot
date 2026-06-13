FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat python3 make g++ cairo-dev pango-dev jpeg-dev giflib-dev
WORKDIR /app

FROM base AS deps
COPY package*.json ./
COPY packages/database/package*.json ./packages/database/
COPY packages/shared/package*.json ./packages/shared/
COPY apps/bot/package*.json ./apps/bot/
RUN npm ci --workspace=apps/bot --workspace=packages/database --workspace=packages/shared

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate --schema=packages/database/prisma/schema.prisma
RUN npm run build --workspace=apps/bot

FROM base AS runner
ENV NODE_ENV=production
RUN addgroup -g 1001 -S nodejs && adduser -S nexus -u 1001
COPY --from=builder /app/apps/bot/dist ./apps/bot/dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
USER nexus
EXPOSE 4000
CMD ["node", "apps/bot/dist/index.js"]
