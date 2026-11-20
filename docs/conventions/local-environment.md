# Local Environment

ClinixCore's local dev infrastructure (Postgres, Redis) is **not owned by this project** — it's a shared stack the developer already runs on this machine, defined in a separate repo at `~/dev/local-infrastructure` (`docker-compose.yml`), independent of `clinix-core/docker-compose.yml` (see [docker](docker.md): this project's own compose file only ever contains its own services, never infra it merely depends on). That same shared stack happens to also run a Keycloak container for other purposes on this machine — **ClinixCore does not use it.** This project's stack is fixed and closed: **React, Spring Boot, PostgreSQL, Redis — nothing else.** Authentication is handled entirely by Spring Security itself (see [backend/coding-standards.md](backend/coding-standards.md)'s Authentication & authorization section), not an external identity provider.

`env-runner` assumes this shared stack is already up before bringing up the project's own services — it does not start/stop it.

## Running containers this project actually uses (as of 2026-11-20)

| Service | Container | Host port | Notes |
| --- | --- | --- | --- |
| Postgres | `local-postgres` (postgres:16-alpine) | `5432` | user `admin` / password `admin`, default database `postgres`. |
| Redis | `local-redis` (redis:8.6-alpine) | `6379` | no auth configured. |

## Conventions for this project on top of that shared stack

- **Database**: connect to the existing `postgres` database using a dedicated Postgres **schema**, `clinixcore` — not a separate database. This avoids any change to the shared `local-infrastructure` repo while still keeping this project's tables isolated. Flyway is configured with `spring.flyway.schemas=clinixcore` (creates the schema on first run); Hibernate's default schema is set to match. If this ever needs to change (e.g. a dedicated `clinixcore` database), that's a change to `~/dev/local-infrastructure`, outside this repo, and needs the developer's sign-off first.
- **Redis**: used as a cache (`@Cacheable`, explicit TTLs) and, once the queue/display flows are built, as the pub/sub backbone for pushing real-time queue updates to `display` screens — never as a system of record (see [backend/coding-standards.md](backend/coding-standards.md)'s Caching section).

## Local dev config values

These are throwaway local credentials for a dev-only stack, not production secrets — still, per [git-conventions](git-conventions.md), they're never committed as literal values inside a tracked `application*.yml`. They live in `clinixcore-server`'s own `.env`/`application-local.yml` (gitignored), with the `api` module's `README.md` documenting the expected shape and these exact local values so a fresh checkout can be configured without guessing.
