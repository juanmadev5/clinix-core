# Local Environment

ClinixCore's local dev infrastructure (Postgres, Redis) is **not owned by this project** — it's a shared stack the developer already runs on this machine, defined in a separate repo at `~/dev/local-infrastructure` (`docker-compose.yml`), independent of `clinix-core/docker-compose.yml` (see [docker](docker.md): this project's own compose file only ever contains its own services, never infra it merely depends on). This project's stack is fixed and closed: **React + Tailwind CSS, ASP.NET Core, PostgreSQL, Redis — nothing else.** Authentication is handled entirely by ASP.NET Core's own authentication/authorization middleware (see [backend/coding-standards.md](backend/coding-standards.md)'s Authentication & authorization section), not an external identity provider.

`env-runner` assumes this shared stack is already up before bringing up the project's own services — it does not start/stop it.

## Running containers this project actually uses (as of 2026-11-20)

| Service | Container | Host port | Notes |
| --- | --- | --- | --- |
| Postgres | `local-postgres` (postgres:16-alpine) | `5432` | user `admin` / password `admin`, default database `postgres`. |
| Redis | `local-redis` (redis:8.6-alpine) | `6379` | no auth configured. |

## Conventions for this project on top of that shared stack

- **Database**: connect to the existing `postgres` database using a dedicated Postgres **schema**, `clinixcore` — not a separate database. This avoids any change to the shared `local-infrastructure` repo while still keeping this project's tables isolated. DbUp's migration runner is configured to target that schema (set the search path/schema in the connection string or in the first migration script itself); EF Core's Fluent API model configuration is set to match. If this ever needs to change (e.g. a dedicated `clinixcore` database), that's a change to `~/dev/local-infrastructure`, outside this repo, and needs the developer's sign-off first.
- **Redis**: used as a cache (`IDistributedCache`, explicit TTLs) and, once the queue/display flows are built, as the pub/sub backbone for pushing real-time queue updates to `display` screens — never as a system of record (see [backend/coding-standards.md](backend/coding-standards.md)'s Caching section).

## Local dev config values

These are throwaway local credentials for a dev-only stack, not production secrets — still, per [git-conventions](git-conventions.md), they're never committed as literal values inside a tracked `appsettings*.json`. They live in `clinix-core-server`'s own `appsettings.Development.json` (gitignored), with the `Api` project's own `README.md` documenting the expected shape and these exact local values so a fresh checkout can be configured without guessing.
