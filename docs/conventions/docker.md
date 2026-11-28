# Docker

Decision rule for when ClinixCore needs a `Dockerfile` and when it needs a `docker-compose.yml`. Nothing else — how the project's infrastructure dependencies (database, cache, auth provider, etc.) are run is out of scope here.

## Dockerfile

- Every runnable service the project owns (the backend in `clinix-core-server`, the frontend in `clinix-core-web`) gets its own `Dockerfile`.

## docker-compose.yml

- **The project root's own `docker-compose.yml` brings up everything this project's day-to-day local environment needs in one shot**: the backend (`clinix-core-server`) plus the Postgres and Redis it runs against, which this project owns outright (its own containers/volumes, defined in that same file) — not infra borrowed from elsewhere. A `web` service for `clinix-core-web` joins it once that project has its own `Dockerfile`.
- **Third-party infra the project depends on but doesn't own still stays out of the root compose file**, in its own separate compose file instead — e.g. Grafana/Prometheus/Loki (see `observability/`). The project's own services connect to that kind of infra the same way they would if it were running anywhere else; only Postgres/Redis are the exception, specifically because this project owns them.
- **Exception — a local test harness that exists specifically to validate one of the project's own services' behavior.** `distributed-harness/docker-compose.yml` bundles an `nginx` reverse proxy alongside 2 replicas of `clinix-core-server`, even though nginx itself is third-party infra. This is allowed only because the whole point of that file is proving `clinix-core-server`'s own distributed/HTTPS readiness (TLS termination, proxy-header trust, Redis-backed rate limiting) — nginx there is test tooling bound to this one validation, not a piece of production infra like Grafana. It reaches the root compose's Postgres/Redis over an external Docker network rather than bundling its own copies of them.
