FROM node:24-slim AS builder

RUN npm install -g --allow-scripts=pnpm pnpm@12.26.0

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc ./
COPY apps/api/package.json ./apps/api/

RUN pnpm install --frozen-lockfile --filter @school-app/api...

COPY apps/api ./apps/api

RUN pnpm --filter @school-app/api build && \
    pnpm --filter @school-app/api deploy --prod /prod/api

FROM node:24-slim AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /prod/api /app
COPY --from=builder /app/apps/api/dist /app/dist

RUN mkdir -p /app/data/archives && chown -R node:node /app

USER node
EXPOSE 3001

CMD ["node", "dist/main.js"]
