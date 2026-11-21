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
6. **security-analyst** — deep, holistic security audit per `docs/conventions/security-review.md`. **Not** a replacement for `code-reviewer`'s per-change security checklist, and not run reflexively on every diff — dispatch it after any change touching authentication/authorization/session/token/credential handling, and before any `dev`→`main` release point. Running it on routine changes that don't touch that surface is wasted cost for no extra signal.

The orchestrator (whichever session is driving) decides when to hand off between them and never skips code-reviewer or qa-tester to save time on a real change, and never lets git-committer commit application code that hasn't actually cleared code-reviewer. `security-analyst` is additive rigor for security-sensitive work, not a gate every change has to pass through.

### Agents are ephemeral — fresh spawn every time, never resumed

**Every dispatch to any of these agents is a brand-new spawn with a fully self-contained prompt.** An agent finishes its task, reports back, and that's the end of it — the orchestrator never resumes a completed agent (via a follow-up message to the same instance) to hand it more work, even closely related follow-up work like "now fix what the reviewer just found." Decided 2026-11-20: "Organiza bien a los agentes para que puedan trabajar bien... no quemar tokens a lo loco."

Why this matters: resuming an agent carries its entire prior transcript forward on every further exchange — the cost compounds with each round trip instead of staying flat. A fresh agent costs exactly what its one self-contained prompt costs, every time, regardless of how many rounds the overall task takes.

What this means in practice: when a review comes back with fixes needed, the orchestrator writes a new, fully self-contained prompt for a *new* `developer` dispatch — exact file paths, line numbers, the finding, and the fix, lifted straight from the review — rather than resuming the agent that wrote the original code. The same applies to every other agent: a second `code-reviewer` confirmation pass is a fresh spawn, not a resume; a `git-committer` follow-up commit is a fresh spawn, not a resume. This doesn't make review any less rigorous — it changes *how* continuity is carried (explicitly, in the prompt, written by the orchestrator) rather than *whether* it exists (implicitly, via the harness resuming a stateful agent).

## Backend architecture decisions already made

- **Multi-module Maven Clean Architecture** (`domain`/`application`/`infrastructure`/`api`) — done, committed on `dev` (`b498681`). `domain`/`application` verified to have zero Spring/JPA on their classpath; `infrastructure` holds the JPA entity/repository split, `api` holds controllers/security/config.
- **Authentication: pure Spring Security, no external identity provider.** Self-issued/self-validated JWTs via Spring Security's OAuth2 Resource Server JOSE support with a locally-held symmetric key (HS256) — no Keycloak, no OIDC discovery, no `issuer-uri`. Role claim is the `Role` enum by name, mapped to the idiomatic `ROLE_<name>` authority so `hasRole(...)`/`@PreAuthorize` work unmodified. A one-time `SYS_ADMIN` bootstrap runs on startup if no user exists yet (env-configured credentials). Password hashing: BCrypt, strength 12. **Done — reviewed (two `code-reviewer` rounds plus a `security-analyst` deep audit), approved, ready to commit on `dev`.**
- **Database**: existing shared `postgres` database, dedicated `clinixcore` schema (not a separate database) — see [local-environment](docs/conventions/local-environment.md) for why.
- **Redis**: caching now, real-time pub/sub for `display`-screen queue updates later (not built yet).

## Auth feature — full review history (closed out, ready to commit)

Multiple review rounds, kept here for the record rather than left scattered across chat history:

- **`code-reviewer`, round 1**: found and confirmed-fixed a login timing side-channel enumerating registered emails, and `/actuator/health` leaking infra detail unauthenticated. Also fixed in the same round: narrowed actuator's wildcard exposure to an explicit allow-list, corrected an unverified comment, strengthened the timing-fix's regression test to actually verify the mock interaction (not just the exception type).
- **`security-analyst` deep audit (first use of this agent)**: found one new blocking issue — `GlobalExceptionHandler` had no dedicated handler for `MethodArgumentNotValidException`, so a validation failure's rejected field value leaked into server logs via the generic catch-all (today: malformed emails; the moment a password-shape DTO constraint ships, real passwords). Fixed: a dedicated handler logs only field name + message, never the rejected value — confirmed via `ListAppender`-based tests and a real HTTP round-trip. Also fixed: `JWT_SECRET` generation guidance (`openssl rand -base64 32`), pinned Testcontainers image versions (were `:latest`), `org.owasp:dependency-check-maven` wired into the parent `pom.xml`.
- **Password hashing detour and revert**: the audit suggested Argon2id; implementing it required an unplanned new dependency (`org.bouncycastle:bcprov-jdk18on`) and caused a real regression — the login-timing-equalization placeholder was BCrypt-formatted, Argon2 rejected it as malformed and failed fast (~0.2ms vs. the real ~30ms), reopening the exact timing vulnerability round 1 had just fixed (empirically measured, ~150x gap). **Decision (tech lead): reverted to BCrypt, strength raised to 12, BouncyCastle dropped** — not proportionate at this stage (one bootstrap user, no user-management endpoints yet) given the concrete regression risk an algorithm swap just demonstrated. The root design flaw was fixed too, not just this one symptom: the hardcoded placeholder-hash-string is gone, replaced by calling the real `PasswordHasher.hash(...)` on a fixed dummy password for the unknown-email case, so this bug class can't recur regardless of any future hasher swap. A new regression test (`BCryptPasswordHasherTimingEqualizationTest`, wiring the *real* hasher, not a mock) guards it going forward.
- **`code-reviewer`, final confirmation round**: approved. Empirically re-verified the BCrypt revert, the dependency removal, the architecture boundaries, and the bootstrap login — clean.
- **Dependency CVE scan: done, clean.** `trivy fs --scanners vuln .` across the whole repo (Maven + the frontend's `pnpm-lock.yaml`) found zero CVEs of any severity, including the brand-new `org.bouncycastle:bcprov-jdk18on` dependency (added then removed again in the revert above). Cross-checked against OSV.dev as a second opinion. One tooling gap found and worked around: Trivy's Maven analyzer drops `test`-scope dependencies (Testcontainers etc.) — see [security-review](docs/conventions/security-review.md) for the OSV.dev-supplement workaround to use going forward whenever a test-scope dep changes.

## Pending

- **Deferred, correctly, with a concrete trigger to act on later**: no CORS config yet (fine until `clinix-core-web` actually starts calling this API — add an explicit allow-listed `CorsConfigurationSource` then, never a wildcard origin + credentials); no JWT revocation mechanism yet (fine until account deactivation/role-change endpoints exist — plan a token-version claim or short-lived-access+refresh pair before that ships, not before).
- **Known pre-existing issue, tracked but not yet scheduled**: `GlobalExceptionHandler`'s catch-all `@ExceptionHandler(Exception.class)` turns unmapped paths and apparently-disabled endpoints into `500` instead of a real `404` (confirmed by hitting `/actuator/heapdump` and a nonsense path with a valid token). Not a security leak, but noisy/misleading for the `sys_admin` observability panel. Needs a dedicated `NoResourceFoundException`/`NoHandlerFoundException` handler ahead of the generic fallback — a small follow-up task, not bundled into whatever's in flight.
- Next after auth lands: user-management endpoints (`sys_admin` creates the first `admin`, `admin` creates `medic`, etc. per `docs/PROJECT.md`) — currently the only account that exists is the bootstrap `SYS_ADMIN`.
- Frontend: stack is confirmed (React) but implementation is out of scope per "Development order" above. Its own `docs/conventions/frontend/` layer gets written once that phase opens.
- No `Dockerfile` yet for `clinixcore-server` (`docs/conventions/docker.md` calls for one eventually) — not blocking, not yet scheduled.
