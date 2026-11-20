# ClinixCore

See [docs/PROJECT.md](docs/PROJECT.md) for the functional specification: roles, permissions, and the flows the system must support. Read it before making any domain/business decision — most "what should happen when..." questions are already answered there.

## Stack (fixed, closed)

**React, Spring Boot, PostgreSQL, Redis — nothing else.** No external identity provider (no Keycloak, no Auth0, no third-party OIDC/OAuth2), no other frontend/backend framework, no additional datastore. A Keycloak container happens to run on this machine's shared dev infra for unrelated purposes — this project never uses it; see [local-environment](docs/conventions/local-environment.md).

## Development order (current priority)

**Backend first, API-complete before any frontend work.** `clinixcore-server` is the only thing being actively developed right now. `clinix-core-web` stays frozen — no features, no fixes, no exploratory changes — until the API covers `docs/PROJECT.md`'s functional scope and is considered done.

- `developer` only takes backend (`clinixcore-server`) tasks for now. A task that targets `clinix-core-web` is out of scope until this phase is explicitly declared closed.
- `env-runner` only needs to bring up the backend (plus whatever infra it depends on) during this phase — no reason to start the frontend if there's nothing calling it yet.
- `qa-tester` tests the API directly (HTTP calls) during this phase — the browser-driven, UI-first testing in its definition applies once frontend work actually starts, not before.
- This also means stack-specific convention docs are only needed for the backend stack for now (see "Pending" below); the frontend's own `docs/conventions/` layer can wait.

## Engineering conventions

These are the project's own standing conventions. Global (every stack):

- [docs/conventions/engineering-principles.md](docs/conventions/engineering-principles.md) — naming, DRY/SOLID, comments, definition of done, scope discipline, ask-vs-assume.
- [docs/conventions/code-review.md](docs/conventions/code-review.md) — review pass order, severity classification, security checklist.
- [docs/conventions/testing-principles.md](docs/conventions/testing-principles.md) — Given-When-Then structure, mocking policy.
- [docs/conventions/error-handling-principles.md](docs/conventions/error-handling-principles.md) — exception handling, logging, correlation ID.
- [docs/conventions/sources-policy.md](docs/conventions/sources-policy.md) — official-docs-only policy, `docs/SOURCES.md`.
- [docs/conventions/git-conventions.md](docs/conventions/git-conventions.md) — commits, branching (`main`/`dev`), PRs.
- [docs/conventions/dependency-management.md](docs/conventions/dependency-management.md) — vetting, versioning, keeping dependencies current.
- [docs/conventions/docker.md](docs/conventions/docker.md) — when a `Dockerfile`/`docker-compose.yml` is needed.
- [docs/conventions/readme-conventions.md](docs/conventions/readme-conventions.md) — root/per-service README structure.
- [docs/conventions/responsive-design.md](docs/conventions/responsive-design.md) — standing requirement for any UI work (frontend phase only, for now).
- [docs/conventions/rest-api-design.md](docs/conventions/rest-api-design.md) — REST conventions shared by any backend stack exposing a REST API.
- [docs/conventions/local-environment.md](docs/conventions/local-environment.md) — the shared local dev infra (Postgres/Redis) this project connects to, and the project-specific decisions on top of it (schema name, Redis usage).

Backend stack (confirmed: **Spring Boot**, multi-module Maven, per the existing `clinixcore-server/pom.xml`) — under [docs/conventions/backend/](docs/conventions/backend/):

- [architecture-principles.md](docs/conventions/backend/architecture-principles.md) — mandatory `domain`/`application`/`infrastructure`/`api` Maven modules, dependency direction.
- [coding-standards.md](docs/conventions/backend/coding-standards.md) — naming, config/secrets, API conventions, auth (pure Spring Security, self-issued JWT, no external identity provider), pagination, data access (Flyway, never Hibernate auto-DDL), caching (Redis), validation, static analysis commands.
- [code-review.md](docs/conventions/backend/code-review.md) — Spring-specific security/performance/anti-pattern checks.
- [testing.md](docs/conventions/backend/testing.md) — JUnit 5/Mockito/AssertJ/Testcontainers, Given-When-Then naming.
- [error-handling.md](docs/conventions/backend/error-handling.md) — `@RestControllerAdvice`, RFC 7807 `ProblemDetail`, SLF4J/Logback + MDC, correlation ID.
- [sources.md](docs/conventions/backend/sources.md) — official docs index for this stack.

Frontend stack: **React** (confirmed — already scaffolded in `clinix-core-web` with Vite/TypeScript/pnpm). Its own `docs/conventions/frontend/` layer is deliberately not written yet — out of scope until the "Development order" phase below opens; don't start frontend implementation work before that regardless of the stack being confirmed.

## Agent team

Work in this repo is orchestrated across specialized agents defined in `.claude/agents/`, each scoped to one stage of the loop and nothing else:

1. **developer** — implements the change.
2. **code-reviewer** — reviews the diff per `docs/conventions/code-review.md` before anything is committed.
3. **env-runner** — brings up a real running instance of the app for testing, and tears it down.
4. **qa-tester** — functionally tests the running app, browser-first for any UI flow (via the `chrome-devtools-mcp` plugin), against the flows in `docs/PROJECT.md`.
5. **git-committer** — the only agent that creates commits, and the only one that ever touches git. Standing authorization from the user (PM, 2026-11-20): commits happen proactively as each reviewed, atomic unit of work lands — no need to ask per change. **No agent ever pushes or touches a remote** — that stays the user's own action, always; this is absolute and doesn't loosen with time.

The orchestrator (whichever session is driving) decides when to hand off between them and never skips code-reviewer or qa-tester to save time on a real change, and never lets git-committer commit application code that hasn't actually cleared code-reviewer.

## Backend architecture decisions already made

- **Multi-module Maven Clean Architecture** (`domain`/`application`/`infrastructure`/`api`) — `clinixcore-server`'s `pom.xml` is currently single-module and needs restructuring into this layout as the first real implementation task. Not yet done.
- **Authentication: pure Spring Security, no external identity provider.** The backend issues and validates its own JWTs against the `User`/`Role` data it owns in Postgres — see [coding-standards](docs/conventions/backend/coding-standards.md)'s Authentication & authorization section. Not yet built.
- **Database**: existing shared `postgres` database, dedicated `clinixcore` schema (not a separate database) — see [local-environment](docs/conventions/local-environment.md) for why.
- **Redis**: caching now, real-time pub/sub for `display`-screen queue updates later (not built yet).

## Pending

- Restructure `clinixcore-server` into the multi-module layout above and wire the base cross-cutting config (Postgres/Flyway, Redis, self-issued-JWT Spring Security, structured logging + correlation ID, RFC 7807 error handling, OpenAPI, Checkstyle) before any domain/business endpoint is built.
- Frontend: stack is confirmed (React) but implementation is out of scope per "Development order" above. Its own `docs/conventions/frontend/` layer gets written once that phase opens.
- `docs/SOURCES.md` will be created the first time an official documentation source actually needs recording (see [sources-policy](docs/conventions/sources-policy.md)) — not before.
