FROM node:24-slim AS builder

RUN npm install -g --allow-scripts=pnpm pnpm@12.26.0

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc ./
COPY apps/web/package.json ./apps/web/

RUN pnpm install --frozen-lockfile --filter @school-app/web...

COPY apps/web ./apps/web

RUN pnpm --filter @school-app/web build

FROM node:24-slim AS runner

WORKDIR /app
ENV NODE_ENV=production \
    NITRO_HOST=0.0.0.0 \
    NITRO_PORT=3000

COPY --from=builder /app/apps/web/.output /app/.output

RUN chown -R node:node /app

USER node
EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
