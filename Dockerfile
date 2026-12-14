# syntax=docker/dockerfile:1
# Production image: Next.js standalone server + a bundled migration script that runs on startup.

FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock ./
# --ignore-scripts: dependency lifecycle scripts must not run during installation.
RUN bun install --frozen-lockfile --ignore-scripts

FROM deps AS build
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Bundles drizzle-orm + pg into one file so the runtime image needs no node_modules for migrations.
RUN bun build scripts/migrate.ts --target=node --outfile=migrate.mjs \
 && bun run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/migrate.mjs ./migrate.mjs
COPY --from=build --chown=app:app /app/drizzle ./drizzle
USER app
EXPOSE 3000
# Migrations are idempotent; the server only starts if they succeed.
CMD ["sh", "-c", "node migrate.mjs && exec node server.js"]
