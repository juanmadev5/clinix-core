# Local Environment

ClinixCore owns its own local dev infrastructure (Postgres, Redis) — defined in the repo root's `docker-compose.yml`, brought up with a single `docker compose up -d` from the repo root. A fresh checkout gets a complete, working environment with one command: no separate repository or pre-existing infra to set up first. This project's stack is fixed and closed: **React + Tailwind CSS, ASP.NET Core, PostgreSQL, Redis — nothing else.** Authentication is handled entirely by ASP.NET Core's own authentication/authorization middleware (see [backend/coding-standards.md](backend/coding-standards.md)'s Authentication & authorization section), not an external identity provider.

`env-runner` brings this project's own Postgres/Redis containers up as part of bringing the backend up — unlike Grafana/Prometheus/Loki (see [docker](docker.md)), which stay third-party infra assumed to already be running separately.

## Services (as defined in the root `docker-compose.yml`)

| Service | Container | Host port | Notes |
| --- | --- | --- | --- |
| Postgres | `clinixcore-postgres` (postgres:16-alpine) | `5433` | user `admin` / password `admin`, default database `postgres`. Host port offset from Postgres's standard `5432` so this container can run alongside any other, unrelated Postgres instance already using the standard port on the same machine — internal container-to-container traffic still uses `5432`. |
| Redis | `clinixcore-redis` (redis:8.6-alpine) | `6380` | no auth configured. Same host-port-offset reasoning as Postgres above (internal traffic still uses `6379`). |

Both use named Docker volumes for persistence (`postgres-data`/`redis-data`) — data survives a `docker compose down` and is only lost with an explicit `docker compose down -v` or `docker volume rm`.

## Conventions for this project on top of that

- **Database**: a dedicated Postgres **schema**, `clinixcore` — not a separate database — inside the single `postgres` database the container ships with. DbUp's migration runner is configured to target that schema (set the search path/schema in the connection string or in the first migration script itself); EF Core's Fluent API model configuration is set to match.
- **Redis**: used as a cache (`IDistributedCache`, explicit TTLs) and as the pub/sub backbone (SignalR backplane) for pushing real-time waiting-room queue updates to `display` screens — never as a system of record (see [backend/coding-standards.md](backend/coding-standards.md)'s Caching section).
- **A fresh environment starts with an empty database.** DbUp's migrations populate the `clinixcore` schema from nothing on first startup — there's no seed data. The first `sys_admin` account still has to be created manually, following the SQL `INSERT` process documented in `clinix-core-server/README.md`'s "Bootstrapping the first sys_admin" section — never auto-provisioned by the running application.

## Local dev config values

These are throwaway local credentials for a dev-only stack, not production secrets — still, per [git-conventions](git-conventions.md), they're never committed as literal values inside a tracked `appsettings*.json`. They live in `clinix-core-server`'s own `appsettings.Development.json` (gitignored), with the `Api` project's own `README.md` documenting the expected shape and these exact local values so a fresh checkout can be configured without guessing.
