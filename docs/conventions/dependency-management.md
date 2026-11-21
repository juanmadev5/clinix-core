# Dependency Management

Applies to every service in ClinixCore, regardless of stack — how a dependency is chosen, versioned, and kept up to date.

## Before adding a new dependency

- **Check an existing dependency doesn't already solve it.** Adding a second library for something already covered by one already installed is duplication at the dependency level, not just the code level.
- **Maintenance is active.** Recent commits/releases, issues actually getting responses — not a project that's gone quiet for a year or more.
- **No commercial or paid licenses, ever.** Never add a library, package, tool, or image that requires a commercial license or a per-seat/per-usage fee — including one that was free in an earlier version and went paid in a later one (check the license of the exact version being added, not just the project's reputation). If the only good option is commercial, find an alternative or write the code; don't ask for an exception.
- If a dependency fails any of these, it's a question for the developer, not a judgment call to make silently.

## Versioning

- **Caret/tilde ranges are allowed for minor/patch versions** (`^1.2.3` in `package.json`, the ecosystem-equivalent floating minor/patch elsewhere) — never a range that allows a major version bump, since that's where breaking changes live.
- The **lockfile is what actually pins the resolved version** and is always committed — a caret range in the manifest is a stated tolerance for what's allowed to move, not a substitute for reproducible installs.
- Bumping a major version is a deliberate, reviewed change (read the changelog, check for breaking changes called out) — never an incidental side effect of a routine dependency update.

## Keeping dependencies current

- Vulnerability/staleness checks use each ecosystem's own native tooling, run manually or wired into CI. No centralized bot/service (Snyk, Dependabot, Renovate) across the project at this point; that's a deliberate choice, not an oversight, and can change if the project's context calls for it later.
- **Trivy** (`trivy fs --scanners vuln .`) is installed on the dev machine and is the fast, cross-ecosystem first pass for dependency CVEs — it covers every ecosystem present in one run and doesn't carry the slow first-time database sync that Maven's `org.owasp:dependency-check` does. Used by `security-analyst` for its deep audits (see [security-review](security-review.md)); ecosystem-native tools stay the documented, repeatable, CI-able command for routine/manual checks outside of a full audit.
