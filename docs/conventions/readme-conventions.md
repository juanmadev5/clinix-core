# README Conventions

ClinixCore has a root `README.md`. Regardless of stack — this is the minimum any human (or agent) needs to get the project running without archaeology.

## Root README — minimum structure

1. **Title + one-line description** — what the project is.
2. **Stack** — brief bullets (frontend/backend/DB/infra). Just enough to orient without opening `CLAUDE.md` or the repository — don't duplicate the detail that already lives there.
3. **Prerequisites** — concrete versions needed to run the project.
4. **Getting started** — steps to bring the whole thing up end to end. For this multi-service project (backend + frontend), this is `docker compose up` from the root — see [docker](docker.md)'s `docker-compose.yml` convention. If a given service needs its own specific setup beyond that, link to that service's own README instead of inlining the detail here.
5. **Environment variables / configuration** — what exists and where it's documented (point to the `.env.example` / config template), not the actual values.
6. **Available commands** — dev/build/test/lint, per service.
7. **Project structure** — only if it isn't obvious at a glance (a 2-level tree is usually enough for a backend+frontend monorepo).

Deployment steps and license are deliberately **not** part of the minimum — add them only if the project genuinely needs them. Same principle as [engineering-principles](engineering-principles.md)'s Scope discipline rule: don't document what isn't there yet.

## Per-service README (`clinix-core-web/README.md`, `clinix-core-server/README.md`)

- Created **only when that service has something specific to document that would clutter the root README** — never by default, same "no empty scaffolding" reasoning as [engineering-principles](engineering-principles.md), applied to documentation.
- The canonical example: a backend service's own config-with-secrets template — that's genuinely backend-specific and would be noise at the root.
- If a service has nothing specific beyond what the root README already covers, it doesn't get its own README.
