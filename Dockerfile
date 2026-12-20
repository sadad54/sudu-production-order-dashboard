# API image (Express + SQLite). The web app is deployed separately as static files (vercel.json).
# Build from the repo root: docker build -t sudu-api .

# ---- build: compile @sudu/shared and the API with the full toolchain --------------------------
FROM node:22-bookworm-slim AS build
WORKDIR /app

# Manifests first, so the dependency layer is reused until a package.json or the lockfile changes.
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace @sudu/shared --workspace @sudu/api --include-workspace-root

COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build --workspace @sudu/shared && npm run build --workspace @sudu/api

# ---- runtime: production dependencies and compiled JavaScript only ----------------------------
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --omit=dev --workspace @sudu/shared --workspace @sudu/api && npm cache clean --force

COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/dist apps/api/dist

WORKDIR /app/apps/api
EXPOSE 3000

# Runs as root on purpose: hosted volumes (Render disks, Railway volumes) are mounted root-owned,
# so a non-root user could not write the SQLite file. The container holds nothing but this API.
#
# On every start: apply migrations and load the demo data only if the database is empty
# (existing orders are kept; demo users are re-synced from the environment), then serve.
CMD ["sh", "-c", "node dist/scripts/seed.js --if-empty && exec node dist/server.js"]
