# Code Review — Backend (Spring Boot)

Stack-specific additions to [code-review](../code-review.md) — read that first.

## Performance

- N+1 queries (Hibernate lazy-loading traps especially), unnecessary loops/allocations, unpaginated large payloads.

## Security

On top of [code-review](../code-review.md)'s minimum:

- Injection (SQL/command) — unparameterized queries, string-concatenated JPQL/native queries instead of `@Param`-bound queries or `Specification`s.
- Broken access control — missing or incorrect `@PreAuthorize`/method-security checks per endpoint/resource. In this project, cross-check every clinical-data endpoint against `docs/PROJECT.md`'s role matrix specifically.
- Sensitive data exposure — secrets/tokens/credentials hardcoded, logged, or committed in `application.yml` (see [coding-standards](coding-standards.md)'s Configuration & secrets section).
- Missing input validation — a request DTO without Bean Validation annotations.
- CORS misconfiguration on the Spring Security filter chain.

## Anti-patterns

- Persistence/API objects leaking into the presentation layer — a JPA `@Entity` returned straight from a controller instead of a DTO.
- Enums persisted or transmitted by ordinal instead of name.

## Static analysis commands

Confirm these pass clean before approving, per [coding-standards](coding-standards.md)'s Static analysis section: `./mvnw compile`, `./mvnw checkstyle:check`.
