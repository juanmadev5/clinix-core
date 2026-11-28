# ClinixCore

Clinic/médico practice management system: appointment scheduling (turnos), historia clínica, and a waiting-room queue display, for both a clinic (with staff roles) and an independent médico.

## Stack

- Frontend: React + Tailwind CSS (`clinix-core-web`).
- Backend: ASP.NET Core, multi-project Clean Architecture (`clinix-core-server`).
- Database: PostgreSQL. Cache / real-time pub-sub: Redis. File storage: AWS S3.
- Observability: Grafana + Prometheus + Loki.

See [CLAUDE.md](CLAUDE.md) and [docs/PROJECT.md](docs/PROJECT.md) for the full functional/engineering detail.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose.
- .NET SDK 10.x, if running the backend directly instead of via Docker (see `clinix-core-server/README.md`).

## Getting started

Bring up Postgres, Redis, and the backend in one shot:

```bash
cp .env.example .env   # fill in JWT_SIGNING_KEY, e.g. `openssl rand -base64 48`
docker compose up -d
```

This is this project's own local dev environment — not the separate [`distributed-harness/`](distributed-harness/README.md) (multi-replica/HTTPS test rig) or [`observability/`](observability/README.md) (Grafana/Prometheus/Loki), each with its own compose file and `README.md`.

`clinix-core-web` isn't containerized yet — see [docs/conventions/docker.md](docs/conventions/docker.md) for where a `web` service would join this compose once it is.

## Environment variables / configuration

- `.env` (gitignored, copy from `.env.example`) — this compose's own `JWT_SIGNING_KEY`.
- `clinix-core-server/src/Api/appsettings.Development.json` (gitignored) — needed only if running the backend directly with `dotnet run` instead of via this compose; see `clinix-core-server/README.md`'s "Configuration" section for the expected shape and values.

## Available commands

See each service's own README for its build/test/lint commands:

- [`clinix-core-server/README.md`](clinix-core-server/README.md)
- [`clinix-core-web/README.md`](clinix-core-web/README.md)

## Project structure

```
clinix-core-server/     ASP.NET Core backend
clinix-core-web/        React frontend
distributed-harness/    Multi-replica/HTTPS test rig for clinix-core-server (separate tooling)
load-testing/           k6 load-testing scripts (separate tooling)
observability/          Grafana + Prometheus + Loki stack (separate tooling)
docs/                   Functional spec and engineering conventions
```
