# SimSolo

Web system for chemical soil analysis interpretation and soil fertility amendment simulation (Paraná, Brazil). UI in Brazilian Portuguese; code in English.

Users can work without an account. With a confirmed account, interpreted analyses are saved to a history, and CSV templates and custom interpretation bounds are stored on the account.

## Running the project

There are two ways to run SimSolo. Both need [Docker](https://docs.docker.com/get-docker/) with Compose v2.

### Option A: everything in Docker (self-hosting, no Bun needed)

Runs PostgreSQL + PostGIS and the production app. The database migrations are applied automatically each time the app container starts.

```bash
git clone git@github.com:matheusa1/TCC.git && cd TCC
cp .env.example .env
```

Edit `.env` and set at least:

- `BETTER_AUTH_SECRET`: generate with `openssl rand -base64 32`. The stack refuses to start without it.
- `BETTER_AUTH_URL`: the URL users will type in the browser (e.g. `https://simsolo.example.com`). Keep `http://localhost:3000` for a local test.
- `POSTGRES_PASSWORD`: required, no default. Generate with `openssl rand -hex 24` (letters and digits only, since it is embedded in the connection URL). For a **new install**, set it before the first start: the database keeps the password it was created with. If you already have a database volume from the previous Compose setup, see [Upgrading an existing database](#upgrading-an-existing-database) instead. To change it later without losing data, run `docker compose exec db psql -U simsolo -c "ALTER ROLE simsolo PASSWORD 'new-password'"`, update `.env` and run `docker compose up -d`.
- `SMTP_*`: needed to send confirmation and password-reset e-mails (see [Environment variables](#environment-variables)).

Then:

```bash
docker compose up -d          # pulls the image from ghcr.io; use `--build` to build it locally instead
docker compose logs -f app    # wait for "Ready"
```

Open http://localhost:3000 (change the port with `APP_PORT` in `.env`).

Common operations:

```bash
docker compose pull && docker compose up -d   # update to the latest published image
docker compose down                           # stop (data is kept in the simsolo-db-data volume)
docker compose down -v                        # stop and DELETE the database
docker compose exec db pg_dump -U simsolo simsolo > backup.sql   # backup
```

If the image cannot be pulled (for example the package is private), run `docker compose up -d --build`. That builds it from this repository.

### Option B: development (Bun on the host, database in Docker)

Requires [Bun](https://bun.sh) (the version pinned in `package.json`).

```bash
bun install
cp .env.example .env      # set BETTER_AUTH_SECRET (openssl rand -base64 32) and POSTGRES_PASSWORD (openssl rand -hex 24)
                          # and put the same password in DATABASE_URL
docker compose up -d db   # PostgreSQL + PostGIS on 127.0.0.1:5434 (DB_PORT in .env)
bun run db:migrate        # applies the SQL migrations in drizzle/
bun run dev               # http://localhost:3000
```

`DATABASE_URL` in `.env.example` already points at that database; replace `CHANGE_ME` with your `POSTGRES_PASSWORD`, and update the port if you changed `DB_PORT`.

### Upgrading an existing database

Before this setup, the Compose database was created with the password `simsolo`, and the volume keeps it. Setting a new random `POSTGRES_PASSWORD` right away would leave the app unable to authenticate. Keep your data and rotate the password in this order:

1. In `.env`, set `POSTGRES_PASSWORD=simsolo` (the current password). If you use the Bun flow, `DATABASE_URL` already has it.
2. `docker compose up -d`
3. Rotate the role inside the existing database: `docker compose exec db psql -U simsolo -c "ALTER ROLE simsolo PASSWORD 'new-password'"` (generate it with `openssl rand -hex 24`).
4. In `.env`, set `POSTGRES_PASSWORD` to the new value and, for the Bun flow, the same value in `DATABASE_URL`.
5. `docker compose up -d` again to recreate the containers with the new password.

Alternatively, if the data does not matter, `docker compose down -v` resets everything and you can start as a new install.

### Docker image

The production image is built by the `Dockerfile` (Next.js standalone output on `node:22-alpine`, runs as a non-root user) and published to GitHub Container Registry by `.github/workflows/docker-publish.yml`:

| Trigger | Tags |
|---|---|
| push to `main` | `latest`, `sha-<commit>` |
| release created by Release Please | `X.Y.Z` (plus `latest` and `sha-<commit>` from the `main` push) |

```bash
docker pull ghcr.io/matheusa1/simsolo:latest
```

The image is published for `linux/amd64` and `linux/arm64`, so it runs natively on Apple Silicon and ARM servers.

Pin a version with `SIMSOLO_TAG=1.0.0` in `.env`. After the first publish, open the package page on GitHub (Packages) and set its visibility to **Public**, otherwise pulling requires `docker login ghcr.io`. The image needs `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` at runtime; without Compose, pass them with `-e` and point `DATABASE_URL` to a PostgreSQL with the PostGIS extension available.

### Versioning and releases

Versions are managed by [Release Please](https://github.com/googleapis/release-please) (`.github/workflows/release-please.yml`). It reads the commits on `main`, keeps a "release PR" open that bumps `package.json`, updates `CHANGELOG.md` and proposes the next version. Merging that PR creates the `vX.Y.Z` tag and GitHub release and publishes the `X.Y.Z` Docker image.

It follows [Conventional Commits](https://www.conventionalcommits.org): `fix:` bumps the patch, `feat:` the minor, and `feat!:` or a `BREAKING CHANGE:` footer the major. Commits that do not follow the format are ignored for versioning, so use these types in the commit (or squashed PR) title that lands on `main`.

The first release is forced to `1.0.0` by `release-as` in `release-please-config.json`. **Remove that line after 1.0.0 is published**, otherwise every release PR keeps proposing 1.0.0.

One-time repository setting: Settings → Actions → General → Workflow permissions → enable "Allow GitHub Actions to create and approve pull requests".

### Troubleshooting

- **`BETTER_AUTH_SECRET` error from `docker compose`**: the variable is missing in `.env`.
- **Port already in use**: set `APP_PORT` and/or `DB_PORT` in `.env`.
- **Apple Silicon / ARM**: supported. The database uses `imresamu/postgis`, a multi-arch build of the official image (the official `postgis/postgis` has no arm64). Override it with `POSTGIS_IMAGE`.
- **Login or links point to the wrong address**: `BETTER_AUTH_URL` must match the public URL exactly.

The database image includes PostGIS (properties store their polygon as a `geography` column). If you created the `simsolo-db-data` volume with the old plain `postgres` image, recreate it (`docker compose down -v`), then run the migrations again, which enables the extension.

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
| `DATABASE_URL` | For accounts and history (set by Compose in Option A) | PostgreSQL connection string. Without it, calculations still work; account and history features report that the database is unavailable. |
| `BETTER_AUTH_SECRET` | Yes in production | Signs and encrypts sessions. Outside production, Better Auth falls back to a development secret. In production, the app fails closed if it is missing. |
| `BETTER_AUTH_URL` | Yes in production | Public base URL, used to build links in e-mails. In production the app fails if it is missing, instead of taking the base URL from the request `Host` header. `.env.example` sets `http://localhost:3000`. |
| `POSTGRES_PASSWORD` | Yes (Docker) | Password of the Compose database. No default; URL-safe characters only. |
| `APP_PORT`, `DB_PORT` | No (Docker) | Host ports for the app (default 3000) and the database (default 5434, localhost only). |
| `SIMSOLO_TAG` | No (Docker) | Image tag to run in Option A. Default `latest`. |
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
