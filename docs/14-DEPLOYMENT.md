# ZA Store — Deployment

Production runs on one VPS managed with [Coolify](https://coolify.io)
(self-hosted, open source). Coolify builds the apps from this repository with
the Dockerfiles in `apps/*`, runs them as containers, and serves them over
HTTPS through its Traefik proxy with Let's Encrypt certificates.

This replaces the earlier Railway (API) + Netlify (storefront) hosting and the
older Nginx/PM2 plan in [01-ARCHITECTURE.md §7](01-ARCHITECTURE.md).

## 1. Server

- Contabo Cloud VPS 4 (EU): 4 vCPU, 8 GB RAM, ~100 GB disk, Ubuntu 24.04,
  with Contabo's daily automatic backup.
- A 4 GB swap file (`/swapfile`, swappiness 10) so Next.js builds have room.
- `ufw` allows incoming 22, 80 and 443 (tcp) and 443/udp only. Ports that
  Docker publishes bypass `ufw`, and Coolify's own dashboard (8000) and
  realtime service (6001–6002) are published that way; see §7.
- SSH by key. Turn password login off once every operator has a key.
- `unattended-upgrades` installs security updates.
- Coolify installed with its official script (which also installs Docker).

## 2. What runs

| Coolify resource | Built from                             | Public address              | Notes                                           |
| ---------------- | -------------------------------------- | --------------------------- | ----------------------------------------------- |
| PostgreSQL 16    | Coolify database                       | none                        | scheduled backups (§6)                          |
| Redis 7          | Coolify database                       | none                        | BullMQ job state: AOF on (`appendonly yes`)     |
| API              | `apps/api/Dockerfile` (default target) | `https://api.example.com`   | port 4000; persistent volume at `/data/uploads` |
| Worker           | `apps/api/Dockerfile`, target `worker` | none                        | same environment variables as the API           |
| Storefront       | `apps/storefront/Dockerfile`           | `https://example.com`       | port 3000; `www` redirects to it                |
| Admin            | `apps/admin/Dockerfile`                | `https://admin.example.com` | port 3000                                       |

Settings shared by the four apps:

- Build pack **Dockerfile**, base directory `/`, the Dockerfile above,
  branch `master`. The images build from the repository root.
- **Coolify's own health check off.** Each image has a `HEALTHCHECK` (API
  `/health`, storefront `/robots.txt`, admin `/login`). With Coolify's check
  off, Coolify waits for the image's one before it moves traffic to a new
  container, so a broken deploy never replaces a working one. (Coolify's own
  check would replace it, and it needs curl, which the images don't include.)
- Watch paths, so a push only rebuilds the apps it touches: the app's own
  folder (`apps/api/**` for the API and the worker), plus `packages/**`,
  `package.json` and `pnpm-lock.yaml`.

## 3. Environment variables

Set them per app in Coolify. They are secrets unless noted; never commit real
values. The `.env.example` file next to each app explains every variable.

**API and worker** (the worker validates the same configuration, so it needs
the same set):

| Variable                                                                                               | Value                                                                                                                        |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                                         | the PostgreSQL resource's internal URL                                                                                       |
| `REDIS_URL`                                                                                            | the Redis resource's internal URL                                                                                            |
| `CORS_ORIGIN` (not secret)                                                                             | `https://example.com,https://www.example.com,https://admin.example.com`                                                      |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CUSTOMER_JWT_ACCESS_SECRET`, `CUSTOMER_JWT_REFRESH_SECRET` | four different random values (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)                    |
| `TWO_FACTOR_ENCRYPTION_KEY`                                                                            | a random value of 32+ characters; set it before anyone turns two-step verification on, and never change it afterwards        |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`                                    | the email provider's SMTP relay                                                                                              |
| `STORE_ADMIN_NOTIFICATION_EMAIL` (not secret)                                                          | where staff notifications go                                                                                                 |
| `ADMIN_APP_URL`, `STOREFRONT_APP_URL` (not secret)                                                     | `https://admin.example.com`, `https://example.com` (links in emails)                                                         |
| `BOOTSTRAP_SUPER_ADMIN_EMAIL`, `BOOTSTRAP_SUPER_ADMIN_PASSWORD`                                        | only for seeding a new database (§4), or with `ADMIN_PASSWORD_RESET=true` to recover the Super Admin; remove them afterwards |

`PORT` (4000), `UPLOAD_DIR` (`/data/uploads`) and `NODE_ENV` (`production`)
come from the image.

**Storefront** — needed at build time (tick "Build Variable"):
`NEXT_PUBLIC_API_URL` = `https://api.example.com/v1`,
`NEXT_PUBLIC_SITE_URL` = `https://example.com`.

**Admin** — needed at build time:
`NEXT_PUBLIC_API_URL` = `https://api.example.com/v1`,
`NEXT_PUBLIC_STOREFRONT_URL` = `https://example.com`.

`NEXT_PUBLIC_*` values are baked into the build: changing one means
redeploying that app.

## 4. First deployment

Order matters: the storefront's build reads the API (it prerenders the CMS
pages and the sitemap, and `scripts/check-api.mjs` stops the build early if
the API does not answer).

1. DNS: A records for `example.com`, `www`, `admin` and `api` pointing at the
   server. If the DNS is on Cloudflare, keep the proxy off (DNS only) until
   the certificates are issued.
2. In Coolify, create the project, then PostgreSQL 16 and Redis 7.
3. Database, one of:
   - **New database**: deploy the API (it creates the schema with
     `prisma migrate deploy` when it starts), then run once in its terminal
     `node dist-seed/prisma/seed-production.js`. That adds the roles,
     permissions, the store row and the Super Admin from
     `BOOTSTRAP_SUPER_ADMIN_*`, and is safe to run again. Then remove
     `BOOTSTRAP_SUPER_ADMIN_PASSWORD`.
   - **Moving existing data**: restore a `pg_dump` of the old database into
     the new PostgreSQL first (the database's Import Backup), and copy the old
     uploads into the API's `/data/uploads` volume. Then deploy the API; it
     only applies the migrations the dump doesn't have yet.
4. Deploy the worker.
5. Deploy the storefront and the admin.
6. Check `https://api.example.com/health`, the storefront home page and a
   product page with a photo, admin sign-in, and a test Cash on Delivery
   order with its emails.

## 5. Updates

- Push to `master`: Coolify rebuilds the apps whose watch paths changed
  (auto deploy through the webhook Coolify shows for each app).
- A new API container runs `prisma migrate deploy` before it serves, while
  the old one keeps serving until the new one is healthy. So a migration must
  work with the code that is still running: add tables and columns freely;
  drop or rename in two deploys (first stop using it, later remove it).
- When the API and the storefront both change, deploy the API first.
- Roll back from the app's previous image in Coolify.

## 6. Backups

- PostgreSQL: a Coolify scheduled backup, daily, keeping two weeks, with an
  S3-compatible destination (for example Cloudflare R2 or Backblaze B2) so a
  copy lives off the server.
- Uploaded photos (`/data/uploads` volume): covered by Contabo's daily server
  backup; Coolify can also back the volume up to the same S3 destination.
- Test a restore now and then: restore the latest dump into a scratch
  database and open the admin against it. An untested backup is not a backup.

## 7. Coolify dashboard and hardening

- Create the Coolify admin account right after installing: registration is
  open for 10 minutes after Coolify starts (`docker restart coolify` reopens
  it), and the first account owns the instance.
- Give the dashboard its own domain (for example `https://coolify.example.com`,
  under Settings) so it is served over HTTPS, then stop exposing ports 8000
  and 6001–6002 publicly. Docker publishes them, so `ufw` does not block them:
  use the `DOCKER-USER` iptables chain or the provider's firewall.
- Keep a copy of `/data/coolify/source/.env` (Coolify's own keys) somewhere
  safe off the server.
- Turn on Coolify notifications (email or Telegram) for failed deployments
  and backups.
- An external uptime check (for example UptimeRobot) on
  `https://api.example.com/health` and on the storefront.
