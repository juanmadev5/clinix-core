# Code Review — Backend (ASP.NET Core)

Stack-specific additions to [code-review](../code-review.md) — read that first.

## Performance

- N+1 queries, unnecessary loops/allocations, unpaginated large payloads.

## Security

On top of [code-review](../code-review.md)'s minimum:

- Injection (SQL/command) — unparameterized queries, string-concatenated LINQ-to-SQL/raw SQL instead of parameterized queries.
- Broken access control — missing or incorrect `[Authorize]`/policy checks per endpoint/resource. In this project, cross-check every clinical-data endpoint against `docs/PROJECT.md`'s role matrix specifically.
- Sensitive data exposure — secrets/tokens/credentials hardcoded, logged, or committed in `appsettings*.json` (see [coding-standards](coding-standards.md)'s Configuration & secrets section).
- Missing input validation — a request DTO without a FluentValidation validator.
- CORS misconfiguration.

## Dependency licensing — check every time, not just once

**No dependency with a commercial/paid license, ever — including one that went paid in a later version.** The .NET ecosystem has a known trap here: `FluentAssertions` v8+ requires a commercial license (see [testing.md](testing.md) and [dependency-management](../dependency-management.md)) — flag it immediately, at any version, if it ever shows up in a `.csproj`. The same check applies to every other new dependency, not just that one by name.

## Anti-patterns

- Persistence/API objects leaking into the presentation layer — an EF Core entity returned straight from a controller instead of a DTO.
- Enums persisted or transmitted by ordinal instead of name.

## Static analysis commands

Confirm these pass clean before approving, per [coding-standards](coding-standards.md)'s Static analysis section: `dotnet build`, `dotnet format --verify-no-changes`.
