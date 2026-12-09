# ZA Store admin dashboard (docs/14-DEPLOYMENT.md).
#
# Build from the repository root:
#   docker build -f apps/admin/Dockerfile \
#     --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/v1 \
#     --build-arg NEXT_PUBLIC_STOREFRONT_URL=https://example.com .
#
# NEXT_PUBLIC_* values are baked into the build, so changing one means a
# rebuild.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS os
# tini so the server gets SIGTERM on redeploys.
RUN apt-get update \
  && apt-get install -y --no-install-recommends tini \
  && rm -rf /var/lib/apt/lists/*

FROM os AS build
RUN npm install -g pnpm@9.15.0 && npm cache clean --force
WORKDIR /repo
# Download every locked package first: this layer stays cached until
# pnpm-lock.yaml changes, so code-only deploys skip the downloads.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch --store-dir /pnpm/store
COPY . .
RUN pnpm install --offline --frozen-lockfile --store-dir /pnpm/store --filter "@za/admin..."
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_STOREFRONT_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_STOREFRONT_URL=$NEXT_PUBLIC_STOREFRONT_URL \
    NEXT_OUTPUT=standalone \
    NEXT_TELEMETRY_DISABLED=1
# @za/shared and @za/types build first, then the dashboard.
RUN pnpm --filter "@za/admin..." run build

FROM os AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/admin/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/admin/.next/static ./apps/admin/.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=6 CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/login').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "apps/admin/server.js"]
