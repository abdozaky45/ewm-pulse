# Build from the root of the repository: docker build --file apps/api/Dockerfile --tag ewm-pulse-api .

FROM node:24-alpine AS base
WORKDIR /repo
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
# Before the source code, so that a code change doesn't install everything again.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/config/package.json packages/config/
# Only used by tests, but the install fails without it.
COPY apps/sap-mock/package.json apps/sap-mock/

# No install scripts here and below: they set up Git hooks and need files that aren't copied yet.
FROM base AS dependencies
RUN pnpm install --frozen-lockfile --ignore-scripts --prod --filter api
# Prisma ships a query compiler for every database it supports, 54 MB in total. This app uses PostgreSQL.
RUN find node_modules/.pnpm/@prisma+client@*/node_modules/@prisma/client/runtime -type f \
  \( -name '*.cockroachdb.*' -o -name '*.mysql.*' -o -name '*.sqlite.*' -o -name '*.sqlserver.*' \) -delete

FROM base AS build
RUN pnpm install --frozen-lockfile --ignore-scripts --filter api...
COPY packages/config packages/config
COPY apps/api apps/api
RUN pnpm --filter api db:generate && pnpm --filter api build

FROM node:24-alpine
WORKDIR /repo/apps/api
ENV NODE_ENV=production API_HOST=0.0.0.0 API_PORT=3100
COPY --from=dependencies /repo/node_modules /repo/node_modules
COPY --from=dependencies /repo/apps/api/node_modules ./node_modules
COPY --from=dependencies /repo/apps/api/package.json ./
COPY --from=build /repo/apps/api/dist ./dist
USER node
EXPOSE 3100
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --start-interval=1s \
  CMD wget --quiet --output-document=/dev/null "http://127.0.0.1:${API_PORT}/health/live"
CMD ["node", "--enable-source-maps", "dist/main.js"]
