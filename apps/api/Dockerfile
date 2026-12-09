# ZA Store API and background worker (docs/14-DEPLOYMENT.md).
#
# Build from the repository root; one Dockerfile, two targets:
#   docker build -f apps/api/Dockerfile .                 -> API (the default, last stage)
#   docker build -f apps/api/Dockerfile --target worker . -> BullMQ worker (src/worker.main.ts)
#
# The API applies pending Prisma migrations when it starts, then serves on
# $PORT (4000). Uploaded product photos live in /data/uploads, which must be a
# persistent volume. One-off bootstrap of a new database (roles, permissions,
# the store row and the first Super Admin; safe to run again):
#   node dist-seed/prisma/seed-production.js

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS os
# openssl for Prisma's engines; tini so the app gets SIGTERM on redeploys.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates tini \
  && rm -rf /var/lib/apt/lists/*

FROM os AS build
RUN npm install -g pnpm@9.15.0 && npm cache clean --force
WORKDIR /repo
# Download every locked package first: this layer stays cached until
# pnpm-lock.yaml changes, so code-only deploys skip the downloads.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch --store-dir /pnpm/store
COPY . .
RUN pnpm install --offline --frozen-lockfile --store-dir /pnpm/store --filter "@za/api..."
# The Prisma client's types come from the schema, so generate it before compiling.
# Then @za/shared and @za/types build first (they are dependencies), then the API.
RUN cd apps/api && pnpm exec prisma generate
RUN pnpm --filter "@za/api..." run build
# The production seed is TypeScript run by ts-node locally; compile it here.
RUN cd apps/api && pnpm exec tsc prisma/seed-production.ts --outDir dist-seed --rootDir . \
  --module commonjs --moduleResolution node --target es2022 --esModuleInterop --skipLibCheck --types node
# Keep production dependencies only (the Prisma CLI is one: it runs the migrations).
# The root `prepare` script installs Git hooks with husky, a dev dependency that
# a production install leaves out (and the image has no .git), so drop it here.
RUN npm pkg delete scripts.prepare \
  && rm -rf node_modules apps/*/node_modules packages/*/node_modules \
  && pnpm install --offline --frozen-lockfile --prod --store-dir /pnpm/store --filter-prod "@za/api..." \
  && cd apps/api && pnpm exec prisma generate

FROM os AS runtime
ENV NODE_ENV=production \
    CHECKPOINT_DISABLE=1
COPY --from=build /repo/node_modules /repo/node_modules
COPY --from=build /repo/packages /repo/packages
COPY --from=build /repo/apps/api /repo/apps/api
RUN mkdir -p /data/uploads && chown node:node /data/uploads
WORKDIR /repo/apps/api
USER node
ENTRYPOINT ["/usr/bin/tini", "--"]

FROM runtime AS worker
CMD ["node", "dist/worker.main.js"]

FROM runtime AS api
ENV PORT=4000 \
    UPLOAD_DIR=/data/uploads
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=5s --start-period=90s --retries=6 CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
