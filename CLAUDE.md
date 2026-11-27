# ClinixCore

See [docs/PROJECT.md](docs/PROJECT.md) for the functional specification: roles, permissions, and the flows the system must support. Read it before making any domain/business decision — most "what should happen when..." questions are already answered there.

## Stack (fixed, closed)

**React + Tailwind CSS, ASP.NET Core, PostgreSQL, Redis, AWS S3, Grafana + Prometheus + Loki — nothing else.** No external identity provider, no other frontend/backend framework, no additional datastore beyond these, **no dependency with a commercial/paid license anywhere, ever** (FluentAssertions v8+ is a named trap in the .NET test stack — never add it). See [local-environment](docs/conventions/local-environment.md) for the shared local dev infra this project connects to.

**S3 bucket**: `clinixcore-attachments-219733829325` (region `us-east-1`), project-owner-confirmed, for §3's adjuntos de estudios médicos (file attachments). Public access fully blocked, SSE-S3 (AES256) encryption, versioning enabled. Consumed by the `PatientAttachments` feature (built, committed, live S3 round-trip verified).

**AWS credentials on this dev machine are a temporary STS session (no `~/.aws/credentials`, no standing env vars), expiring periodically** — the .NET AWS SDK's default credential chain can't resolve them on its own. Before `env-runner` starts the app for any S3-touching QA, export fresh ones into the same process: `aws configure export-credentials --format env-no-export` and set those three vars (`AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`/`AWS_SESSION_TOKEN`) in the shell that launches `dotnet run`. Not a code bug — a standing local-environment quirk until this machine gets a real IAM user/role for the app.

**Observability pivot (project-owner-confirmed, replaces the earlier Postgres-backed system-metrics/technical-errors design):** system load/performance metrics and technical-error/application logs are viewed in **Grafana**, not a custom sys_admin API panel. Only the **audit-events** trail (`docs/PROJECT.md` §6's "who did what" business-action log) stays as a Postgres-persisted, `sys_admin`-only API — it is not telemetry, it is the system's own audit record, and must survive independently of whether the observability stack is even running.
- **Metrics**: `OpenTelemetry.Extensions.Hosting` + `OpenTelemetry.Exporter.Prometheus.AspNetCore` (official .NET SDK, MIT) instrument ASP.NET Core's built-in HTTP-request metrics plus process/runtime metrics, exposed at a `/metrics` endpoint in Prometheus text-exposition format for Prometheus to scrape. Replaces and removes the earlier hand-rolled `GET /api/v1/sys-admin/system-metrics` endpoint entirely — it was commit-then-superseded, not a design the project kept.
- **Logs**: Serilog keeps writing to console and to a **rolling local file** (both already/still required locally), and additionally ships via `Serilog.Sinks.Grafana.Loki` (MIT) directly to Loki — three sinks, no log-shipping agent. Removes and replaces the earlier Postgres-persisted `technical_errors` table/endpoint entirely — an unhandled exception is now just a structured log event like any other, not a separate durable record.
- **Grafana + Prometheus + Loki themselves are infra this project depends on but doesn't own** (same category as Postgres/Redis — see [local-environment](docs/conventions/local-environment.md)), stood up via their own `docker-compose.yml`, project-owner-confirmed to live wherever is convenient (not required to be inside `~/dev/local-infrastructure`) — never inside `clinix-core-server`'s own compose file, per [docker.md](docs/conventions/docker.md)'s existing rule.

Backend project: **`clinix-core-server`** (hyphenated, matching `clinix-core-web`'s naming).

## Development order (current priority)

**Backend and frontend now develop in parallel, project-owner-confirmed.** This replaces the earlier "backend first, frontend frozen" phase. The backend (`clinix-core-server`) remains the source of truth for every contract: `clinix-core-web` is built against **mocked data that mirrors each backend feature's real, documented request/response shape** (see [docs/conventions/frontend/architecture-principles.md](docs/conventions/frontend/architecture-principles.md)'s mock-layer pattern), specifically so that once a given backend feature is done, swapping its frontend mock for a real fetch is a one-line change, not a rewrite — never a shortcut/"good enough for now" mock that drifts from the real contract.

- `backend-developer` and `frontend-developer` are two separate agents now (previously one `developer` agent covering both) — dispatch whichever matches the task; neither touches the other's codebase.
- `env-runner` brings up both `clinix-core-server` and `clinix-core-web` together once a frontend task needs a live check (e.g. visually verifying a screen) — still backend-only when the task at hand is purely backend.
- `qa-tester` goes browser-first for any UI flow now, per its own standing definition — API-direct HTTP testing remains how backend-only changes are tested.
- Frontend package manager: **pnpm only, never npm**.
- i18n: **multi-language from the start** (project-owner-confirmed) — `react-i18next`, no literal UI strings in JSX ever, per [docs/conventions/frontend/coding-standards.md](docs/conventions/frontend/coding-standards.md).

## Engineering conventions

These are the project's own standing conventions. Global (every stack):

- [docs/conventions/engineering-principles.md](docs/conventions/engineering-principles.md) — naming, DRY/SOLID/KISS, comments, definition of done, scope discipline, ask-vs-assume.
- [docs/conventions/code-review.md](docs/conventions/code-review.md) — review pass order, severity classification, security checklist.
- [docs/conventions/testing-principles.md](docs/conventions/testing-principles.md) — Given-When-Then structure, mocking policy.
- [docs/conventions/error-handling-principles.md](docs/conventions/error-handling-principles.md) — exception handling, logging, correlation ID.
- [docs/conventions/sources-policy.md](docs/conventions/sources-policy.md) — official-docs-only policy, `docs/SOURCES.md`.
- [docs/conventions/git-conventions.md](docs/conventions/git-conventions.md) — commits (no AI-attribution trailers, ever), branching (`main`/`dev`), PRs.
- [docs/conventions/dependency-management.md](docs/conventions/dependency-management.md) — vetting, versioning, keeping dependencies current, **no commercial licenses ever**.
- [docs/conventions/docker.md](docs/conventions/docker.md) — when a `Dockerfile`/`docker-compose.yml` is needed.
- [docs/conventions/readme-conventions.md](docs/conventions/readme-conventions.md) — root/per-service README structure.
- [docs/conventions/responsive-design.md](docs/conventions/responsive-design.md) — standing requirement for any UI work (frontend phase only, for now).
- [docs/conventions/rest-api-design.md](docs/conventions/rest-api-design.md) — REST conventions shared by any backend stack exposing a REST API.
- [docs/conventions/local-environment.md](docs/conventions/local-environment.md) — the shared local dev infra (Postgres/Redis) this project connects to, and the project-specific decisions on top of it (schema name, Redis usage).
- [docs/conventions/security-review.md](docs/conventions/security-review.md) — scope/method for `security-analyst`'s deep audits, distinct from `code-reviewer`'s per-change checklist.

Backend stack (**ASP.NET Core**, multi-project Clean Architecture solution) — under [docs/conventions/backend/](docs/conventions/backend/):

- [architecture-principles.md](docs/conventions/backend/architecture-principles.md) — mandatory `Domain`/`Application`/`Infrastructure`/`Api` `.csproj` projects, dependency direction, Controllers (never Minimal APIs), organize-by-feature with matching names across layers.
- [coding-standards.md](docs/conventions/backend/coding-standards.md) — naming, config/secrets, API conventions, auth (pure ASP.NET Core JWT Bearer, self-issued, no external identity provider, no login-timing side-channel), pagination, data access (DbUp, never EF Core Migrations; one `IEntityTypeConfiguration<T>` and one repository interface per entity/aggregate), caching (Redis, strategic only), validation (FluentValidation), static analysis commands.
- [code-review.md](docs/conventions/backend/code-review.md) — ASP.NET-specific security/performance/anti-pattern checks, including the FluentAssertions-license trap.
- [testing.md](docs/conventions/backend/testing.md) — xUnit/Moq/built-in `Assert` (never FluentAssertions)/Testcontainers for .NET, Given-When-Then naming.
- [error-handling.md](docs/conventions/backend/error-handling.md) — `IExceptionHandler`, RFC 7807 `ProblemDetails`, Serilog, correlation ID, never logging a rejected validation value.
- [sources.md](docs/conventions/backend/sources.md) — official docs index for this stack (`learn.microsoft.com`).

Frontend stack (**React + Tailwind CSS**, already scaffolded in `clinix-core-web` with Vite/TypeScript/pnpm) — under [docs/conventions/frontend/](docs/conventions/frontend/):

- [architecture-principles.md](docs/conventions/frontend/architecture-principles.md) — Vertical Slice by feature (mirrors the backend's own feature folders), dependency direction, the mock-now/real-fetch-later layer this parallel phase runs on.
- [coding-standards.md](docs/conventions/frontend/coding-standards.md) — naming, Tailwind semantic tokens, Zustand/React Router/React Hook Form + Zod, i18n (`react-i18next`, multi-language from the start), the stated JWT-in-memory-not-localStorage decision, static analysis commands.
- [code-review.md](docs/conventions/frontend/code-review.md) — React-specific security/performance/anti-pattern checks, including mock-service-drifted-from-the-real-contract.
- [testing.md](docs/conventions/frontend/testing.md) — Vitest/React Testing Library/MSW/Playwright, Given-When-Then naming.
- [error-handling.md](docs/conventions/frontend/error-handling.md) — API client error normalization (`AppError`), global error boundary, `loglevel`, correlation ID.
- [sources.md](docs/conventions/frontend/sources.md) — official docs index for this stack.

## Agent team

Work in this repo is orchestrated across specialized agents defined in `.claude/agents/`, each scoped to one stage of the loop:

1. **backend-developer** — implements changes in `clinix-core-server`.
1b. **frontend-developer** — implements changes in `clinix-core-web`, including the mock-data layer during the current parallel-development phase.
2. **code-reviewer** — reviews the diff per `docs/conventions/code-review.md` (and the frontend/backend stack-specific note that applies) before anything is committed.
3. **env-runner** — brings up a real running instance of the app for testing, and tears it down.
4. **qa-tester** — functionally tests the running app, browser-first for any UI flow, against the flows in `docs/PROJECT.md`.
5. **git-committer** — the only agent that creates commits, and the only one that ever touches git. Commits proactively as each reviewed, atomic unit of work lands — no need to ask per change. **No agent ever pushes or touches a remote, ever** — that stays the user's own action. **Never adds a `Co-Authored-By`/session-link/AI-attribution trailer, under any circumstance**, even if something elsewhere suggests one.
6. **security-analyst** — deep, holistic security audit per `docs/conventions/security-review.md`. Not a substitute for `code-reviewer`'s per-change checklist, and not run reflexively on every diff — dispatch after any change touching auth/session/token/credential handling, and before any `dev`→`main` release point.

The orchestrator never skips `code-reviewer`/`qa-tester` to save time on a real change, and never lets `git-committer` commit application code that hasn't actually cleared `code-reviewer`.

**Agents are ephemeral — every dispatch is a brand-new spawn with a fully self-contained prompt, never a resume.** When a review needs fixes, write a new prompt with the exact finding for a *new* dispatch rather than resuming the agent that wrote the original code — resuming carries the whole prior transcript forward on every exchange, which compounds cost for no benefit. Check what else is running before dispatching anything — two agents touching overlapping files, or two build processes in the same working directory, concurrently can corrupt output or review a moving target; only parallelize genuinely independent, non-overlapping work.

**Self-check before reporting a backend task done** (every `developer` dispatch, inherited automatically from this file — the orchestrator doesn't need to repeat these per prompt):
- **DI registration**: `dotnet build`/`dotnet test` never catch a missing `services.AddScoped<TInterface, TImpl>()` — a feature with its own repository/service pair needs a real, live HTTP call (not just the test suite) to prove the DI graph actually resolves. This already caused one regression (`Prescriptions` shipped 500ing on every call).
- **No magic role strings**: every `[Authorize(Roles = ...)]` uses a `RoleGroups` constant or `nameof(Role.X)`, never a raw comma-joined literal.
- **No comment ever points at a project document** (`docs/...`, `CLAUDE.md`) — state the reasoning inline. This has recurred multiple times; when fixing one instance, `grep` the whole `src/`/`tests/` tree for the same pattern (`docs/PROJECT|docs/conventions|CLAUDE\.md`) before reporting done, don't assume it's isolated to the current diff.
- **Mirroring an existing feature** (e.g. a new clinical-data slice shaped like `ConsultationNotes`): diff the new feature's DI registrations/wiring against the template's, line for line, not just its business logic.
- **git-committer**: re-confirm the final commit message has no `Co-Authored-By`/`Claude-Session` trailer by reading it back *after* the commit is made, not just before — a generic session-level attribution reminder has slipped one in twice already despite this file's standing prohibition.

## Backend architecture decisions

- **Multi-project Clean Architecture** (`Domain`/`Application`/`Infrastructure`/`Api` under `clinix-core-server/src/`) — done.
- **Authentication: pure ASP.NET Core, no external identity provider.** Self-issued/self-validated JWTs via `Microsoft.AspNetCore.Authentication.JwtBearer` against a locally-held signing key. Password hashing: `BCrypt.Net-Next`.
- **Database**: existing shared `postgres` database, dedicated `clinixcore` schema (not a separate database) — see [local-environment](docs/conventions/local-environment.md). Migrations via DbUp.
- **Redis**: caching strategically (see [coding-standards.md](docs/conventions/backend/coding-standards.md)), real-time pub/sub for `display`-screen queue updates planned for later.
- **User creation hierarchy** (`docs/PROJECT.md` §2): `sys_admin` creates exactly one initial account, ever (`admin` for the clinic case, or `medic` directly for the independent case), then `admin` creates `admin`/`medic`/`reception`/`display`, and `medic` creates `special` only when no `admin` account exists anywhere (institution mode is derived from that existence check — no separate settings table). `admin`→`admin` is a deliberate, project-owner-confirmed extension beyond the spec's literal wording — a real hospital needs more than one admin account — and self-action (deactivating/reactivating or resetting one's own account) is never allowed regardless of role, so an admin can never act on their own account.
- **Admin-on-admin step-up re-authentication**: because `admin`→`admin` is allowed, deactivating/reactivating/resetting the password of another `admin` account additionally requires the acting admin to resubmit their own current password in the request body, verified against their own stored hash — closing the gap where a leaked `admin` token alone would otherwise be enough to act on another admin account, a capability that used to be `sys_admin`-only. Every other acting-role/target-role pair is unaffected. See `clinix-core-server/README.md`'s "Deactivating/reactivating accounts" section.
- **The first `sys_admin` account is created manually**, via a documented SQL `INSERT` an operator runs directly against Postgres — never auto-provisioned by the running application. A small CLI utility prints a correctly-hashed password for that `INSERT`.

## Pending

- **Auth + user-creation hierarchy done and committed** (`sys_admin`→`admin`/`medic`, `admin`→`medic`/`reception`/`display`, `medic`→`special`), email casing normalized app-level on both read/write, plus rate-limiting, enum/error-shape hardening from its security review.
- **Institution specialties (create/list) built and committed** — first slice toward `docs/PROJECT.md` §4 (turnos). Same clinic/independent mode derivation as user creation: `admin` creates specialties if one exists, the lone `medic` self-creates them otherwise.
- **Médico schedule configuration and médico-specialty enablement built, committed, and QA'd over live HTTP** — second slice toward turnos. `Admin` configures any médico's schedule/specialties in clinic mode; the médico self-configures only in independent mode (no `Admin` exists).
- **Basic patient registry (create/list) built, committed, and QA'd over live HTTP** — third and final slice before turnos itself. `Reception`/`Medic`/`Special` only; identification fields only (name, date of birth, phone) — full historia clínica (§3: diagnósticos, recetas, alergias, adjuntos) is a separate, later feature. Next: turnos itself (slot calculation from schedule ÷ consultation duration, reception booking flow, now that specialties/médico-config/patients all exist).
- **Rate limiting now Redis-backed — horizontal scale-out gap closed.** The login/user-creation/specialty-creation limiters moved from ASP.NET Core's in-memory `PartitionedRateLimiter` to a custom Redis-backed atomic fixed-window counter (`src/Api/RateLimiting/`), proven live across 2 instances behind nginx: the shared limit held at exactly 10/min total, not 2×. No new dependency (reuses the project's existing Redis).
- **A required-but-missing field in a request body produces a generic "body is missing or malformed" error instead of a field-specific one** (found during patient-registry QA: omitting `full_name` entirely, vs. sending `full_name: ""`, gets a worse error because `System.Text.Json` rejects the non-nullable-string binding before FluentValidation ever runs). Same root-cause family as the JSON-casing nit above — both are model-binding-vs-FluentValidation DX gaps on `InvalidModelStateResponseFactory`'s edges. Low priority, not yet scheduled.
- **JSON request bodies silently ignore unmapped/wrong-cased fields instead of rejecting them** (standard `System.Text.Json` behavior, not specific to any one feature) — a client sending `startTime` instead of `start_time` gets no "unknown field" error, just a confusing downstream validation failure on whatever defaulted. Found during médico-schedule QA. Low priority, API-wide; worth a global `JsonSerializerOptions.UnmappedMemberHandling = Disallow` (or equivalent) if it ever actually trips up a real client. Not yet scheduled.
- **Local distributed/HTTPS test harness built**: `clinix-core-server/docker-compose.yml` runs 2 backend replicas behind an `nginx` reverse proxy terminating TLS via a locally-trusted `mkcert` certificate (`https://localhost:8443`), round-robin load-balanced, with ASP.NET Core's Forwarded Headers middleware trusting only the harness's own Docker network (`172.28.0.0/16`) for `X-Forwarded-For`/`-Proto`/`-Host` — closes the rate-limiter's proxy-header gap. `Dockerfile for clinix-core-server` done as part of this. Left running (project-owner wants to actually use it), alongside the separate single-instance `dotnet run` dev workflow on :5002 (unchanged, still the default for day-to-day development) and the separate observability stack. A full `security-analyst` pentest pass against this HTTPS-fronted harness is next, project-owner-confirmed to run now rather than deferred further.
- **TOCTOU on the one-time/no-admin-exists invariants.** `UserCreationService`'s existence checks (sys_admin's one-time account, medic→special gated on no-admin) are check-then-act, not transaction/DB-level safe — a genuine race could let two concurrent requests both pass the check. Narrow window, bootstrap-only; needs a serializable transaction or a partial unique index, not a quick fix. Not yet scheduled.
- **No structured logging yet for account-creation/login events** that `docs/PROJECT.md` §6 requires as `sys_admin` observability-panel input (creation events, failed logins). Pre-existing gap across both the auth and user-creation features, not a regression in either. Belongs with the actual observability-panel feature, not yet scheduled.
- **Grafana/Prometheus/Loki stack + OpenTelemetry metrics + Serilog Loki sink** — in progress (see the "Observability pivot" note under Stack above). Removes the `SystemMetrics` and `TechnicalErrors` features entirely once done.
- **`UsersController.Create` and `SpecialtiesController.Create` both build their Location header from raw string concatenation** instead of `CreatedAtAction(nameof(...))`, because neither has a `GetById` action yet to point at. Low priority — nothing consumes the Location header today. Revisit once a `GetById` action exists for either.
- **`UserRepository.IsUniqueEmailViolation` matches on any Postgres unique-violation on the `users` table**, not specifically the `email` index — correct today since `email` is the only non-PK unique constraint, but will silently mislabel a future unique constraint's violation as `EmailAlreadyRegisteredException`. Tighten to check the constraint name once a second unique constraint is ever added. Not urgent.
- **No token-revocation story for the self-issued JWT.** Expiry (60 min) is enforced correctly, but there's no `jti`/denylist or logout endpoint — a leaked token stays valid for the full window regardless of any server-side action. Proportionate to flag now, not fix now, given the small bootstrap-only account set currently in play; needs a deliberate design decision (denylist in Redis vs. shorter expiry + refresh tokens) before it's relied on beyond current scope. Not yet scheduled.
- `Dockerfile` for `clinix-core-server` — not yet scheduled.
- Frontend implementation — out of scope until "Development order" says otherwise; Tailwind isn't wired into `clinix-core-web` yet; its own `docs/conventions/frontend/` layer doesn't exist yet.
