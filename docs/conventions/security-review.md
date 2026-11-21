# Security Review (Deep Audit)

This is the **deep**, periodic/milestone-triggered security audit — distinct from the lighter, per-change security checklist every `code-reviewer` pass already runs (see [code-review](code-review.md)'s "Security checklist" section). The two don't duplicate each other: `code-reviewer` checks the current diff is not obviously broken; this note governs a holistic sweep of the whole security-relevant surface, run by the `security-analyst` agent.

## When this runs (orchestrator decision, not automatic on every change)

- After any change that touches authentication, authorization, session/token handling, password/credential storage, or role/permission enforcement.
- Before any `dev` → `main` release point.
- On demand, whenever the orchestrator or the user judges it's warranted.
- **Not** on every routine change — that's what `code-reviewer`'s lighter per-change checklist is for. Running a full deep audit on a change that doesn't touch security-sensitive surface is wasted cost, not extra rigor.

## Tooling

**Trivy is installed on this machine and is the first tool to reach for** — it's dramatically faster than Maven's `org.owasp:dependency-check` (whose first-run NVD sync alone can blow well past 15 minutes, observed firsthand on this project) and covers dependency CVEs, secrets, and misconfiguration in one pass:

- `trivy fs --scanners vuln,secret,misconfig .` from the repo root — dependency vulnerabilities across every ecosystem present (Maven, npm/pnpm once the frontend is in scope), a built-in secret scanner, and basic misconfiguration checks, all in one run.
- Use it as the fast, default first pass for both "Dependency vulnerabilities" and "Secrets scanning" below. Ecosystem-native tools (`mvn org.owasp:dependency-check:check`, `pnpm audit`) stay available as the documented, repeatable, CI-able per-ecosystem command per [dependency-management](dependency-management.md) — run them too when time allows or for a second opinion on a Blocking finding, but don't let their slowness block a timely audit when Trivy already gives a fast, real answer.
- **Known gap, confirmed empirically (2026-11-21): Trivy's Maven `pom.xml` analyzer silently drops `test`-scope dependencies** (Testcontainers and friends never showed up in its resolved package list, with or without `--include-dev-deps` — that flag only restores pnpm `devDependencies`, not Maven test scope). Whenever a Maven `test`-scope dependency is added or bumped, cross-check it directly against the [OSV.dev API](https://osv.dev/) as a supplement — don't assume a clean `trivy fs` pass covered it.

## What a deep audit actually covers

1. **Full OWASP Top 10 sweep** — fetch the current **[OWASP Top 10](https://owasp.org/Top10/2025/)** page rather than relying on memory (per [sources-policy](sources-policy.md)), and go through the whole repo's security-relevant surface against it, not just the latest diff.
2. **Dependency vulnerabilities** — `trivy fs --scanners vuln .` first (fast, whole-project, every ecosystem present), cross-checked with each ecosystem's own native tooling per [dependency-management](dependency-management.md) (`mvn org.owasp:dependency-check:check`, `pnpm audit`) when time allows — across the whole project, not just newly-added dependencies.
3. **Secrets scanning, whole repo** — `trivy fs --scanners secret .` (and `trivy repo` / a full git-log sweep for anything Trivy's working-tree scan wouldn't catch in history) to confirm no credential, API key, or token is committed anywhere in git history reachable from `dev`/`main` (not just the current working tree), and that every secret-shaped config value is sourced from an environment variable with no tracked default beyond a placeholder.
4. **Role/permission matrix audit** — walk every endpoint that exists against `docs/PROJECT.md`'s role matrix exhaustively, not just the ones a recent diff touched. Specifically check for the scenarios `docs/PROJECT.md` calls out as sensitive: `admin`/`sys_admin` ever reaching clinical/patient data, `special`'s automatic access leaking into a clinic context where `admin` should decide case by case, any role other than `reception` able to cancel/reprogram a turno, a `display` assignment bypassing the consultorio-number rule.
5. **Token/session lifecycle** — for a JWT-based scheme (this project's current approach, see [backend/coding-standards.md](backend/coding-standards.md)'s Authentication & authorization section): signing algorithm and key strength, key storage (never committed, never logged), token expiration, whether revocation is possible/needed, whether refresh (if any) is itself abusable.
6. **Crypto choices** — password hashing algorithm and cost factor, any other cryptographic primitive in use, checked against current guidance (not assumed from memory) via official sources.
7. **Transport/config hardening** — CORS configuration, security headers, actuator/management endpoint exposure, error responses (no stack traces/internal paths leaking to a client — see [backend/error-handling.md](backend/error-handling.md)).

## Reporting

Same severity vocabulary as [code-review](code-review.md) (Blocking / Non-blocking) for consistency across the whole pipeline — a deep audit's "Blocking" still means "must fix before this ships," it doesn't need its own separate scale. Each finding: concrete location, the actual risk (not a generic OWASP category name), and the concrete fix. Findings get verified the same way `code-reviewer` already does for this project — against the real running app/data where that's the only way to actually confirm something (timing, real HTTP responses, real `trivy`/`dependency-check`/`audit` output), never asserted from reading code alone when it's checkable.
