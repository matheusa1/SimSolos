# SimSolo

Web system for chemical soil analysis interpretation and soil fertility amendment simulation (Paraná, Brazil). UI in Brazilian Portuguese; code in English.

Users can work without an account. With a confirmed account, interpreted analyses are saved to a history, and CSV templates and custom interpretation bounds are stored on the account.

Requirements: [Bun](https://bun.sh) (the version pinned in `package.json`) and Docker with Compose, for the local PostgreSQL database.

## Setup

```bash
bun install
cp .env.example .env      # set BETTER_AUTH_SECRET: openssl rand -base64 32
docker compose up -d      # PostgreSQL + PostGIS on port 5434
bun run db:migrate        # applies the SQL migrations in drizzle/
bun run dev               # http://localhost:3000
```

`bun run db:migrate` reads `DATABASE_URL` from `.env`. Bun loads `.env` for scripts, and `drizzle-kit` also loads it on its own, so the migration command needs no extra flags. Run it again after pulling new migrations. `bun run db:generate` is only needed when you change the schema in `src/server/db/schema/`.

The database image includes PostGIS (properties store their polygon as a `geography` column). If you created the `simsolo-db-data` volume with the old plain `postgres` image, recreate it (`docker compose down -v`) or make sure the new image starts on it, then run `bun run db:migrate`, which enables the extension.

Samplings (imported from CSV or typed by hand) are saved in `sampling` and `sampling_sample` (migration `0004`): the values stay as typed in `jsonb` (versioned by `format_version`) so incomplete or invalid samples fit, and each sample keeps its position in `location`. The properties FK is `ON DELETE SET NULL`, so a sampling outlives its property. The history list merges analyses and samplings in `listHistory`. Migration `0006` adds `sampling.name` and the per-sample `client_id` and `origin` (existing rows are named after their file and marked as `csv`). A sampling is rewritten as a whole document (`updateSamplingAction`); run `bun run db:migrate` before using it.

The analysis history also uses it: `analysis.location` (`geography(Point,4326)`, nullable) stores where a CSV plot was positioned inside its linked property. When generating a migration that adds a `geography` column with `bun run db:generate`, check the SQL: drizzle-kit quotes the type (`"geography(Point,4326)"`) in `ADD COLUMN`, which PostgreSQL rejects; remove the quotes by hand, as in `drizzle/0003_*.sql`.

Interpolated sample map: `src/interpolation/` is a pure module (no React, no MapLibre) behind the `Interpolator` interface (`interpolate` for the grid, `estimate` for one point). `idwInterpolator` is the only implementation; to compare another method (e.g. kriging), implement the interface and swap it in `use-interpolation-dialog.ts`, the only place that names the algorithm. `leaveOneOut` / `leaveOneOutByElement` give the cross-validation RMSE and MAE per element for any interpolator. Color classes come from the default `interpretationRules`, and the grid is computed in the browser with the modular `@turf/*` packages.

Other scripts:

```bash
bun run test     # Vitest; repository tests use PGlite, so Docker is not needed
bun run lint
bun run build
bun run start    # production server, after bun run build
```

## Environment variables

Copy `.env.example` to `.env`. Never commit `.env`.

| Variable | Required | Behaviour |
|---|---|---|
| `DATABASE_URL` | For accounts and history | PostgreSQL connection string. Without it, calculations still work; account and history features report that the database is unavailable. |
| `BETTER_AUTH_SECRET` | Yes in production | Signs and encrypts sessions. Outside production, Better Auth falls back to a development secret. In production, the app fails closed if it is missing. |
| `BETTER_AUTH_URL` | Yes in production | Public base URL, used to build links in e-mails. In production the app fails if it is missing, instead of taking the base URL from the request `Host` header. `.env.example` sets `http://localhost:3000`. |
| `SMTP_HOST` | For sending e-mail | Empty means no SMTP server. |
| `SMTP_PORT` | No | Defaults to `465` when `SMTP_SECURE=true`, otherwise `587`. |
| `SMTP_SECURE` | No | `true` for implicit TLS (usually port 465); `false` for STARTTLS (usually port 587). Default `false`. |
| `SMTP_USER` | If the server needs login | Enables SMTP authentication. With authentication, STARTTLS is required even outside production. |
| `SMTP_PASSWORD` | If `SMTP_USER` is set | SMTP password. |
| `SMTP_FROM` | With `SMTP_HOST` | Sender shown on e-mails, e.g. `SimSolo <no-reply@example.com>`. Without it, SMTP counts as not configured. |

### E-mail delivery

- **SMTP configured:** confirmation and password-reset e-mails are sent through it.
- **Not configured in development:** the link is printed in the server log as `[email] SMTP not configured, <kind> link: <url>`. Use this link to confirm accounts or reset passwords locally.
- **Not configured in production, or a send failure:** the server logs an error without the link, credentials or internal details. The user sees the same response as a successful request, so account existence is not revealed.
- **TLS in production:** plain SMTP is refused. Use `SMTP_SECURE=true` on port 465, or `SMTP_SECURE=false` on port 587 (STARTTLS is required).

## Deployment notes

- **Reverse proxy must set `x-forwarded-for`.** Better Auth takes the client IP from this header for rate limiting. Without it, every request is counted under one shared key per path. The auth rate limit is 3 sign-in or sign-up requests per 10 seconds, so one user can block sign-in for the whole site. The server logs a warning when it cannot determine a client IP.
- **Rate limiting is in memory, per instance.** Each app instance keeps its own counters, so with several instances the effective limit is multiplied by the number of instances.
- Set `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` before starting the production server.
