# Coding Standards — Backend (Spring Boot)

Stack-specific additions to [engineering-principles](../engineering-principles.md) — read that first.

## Build tool

- **Maven, always** — never Gradle. `pom.xml` (one per module, per [architecture-principles](architecture-principles.md)) is the single source of truth for dependencies/plugins.
- Standard lifecycle commands: `mvn compile`, `mvn test`, `mvn package`, `mvn verify` — docs/scripts reference these directly, never a wrapper that hides which one is actually running. Use the `./mvnw` wrapper already committed in the project.

## API style

Every endpoint is a `@RestController` — there's no Minimal-API-style alternative in mainstream Spring. Routing lives in the `api` module only.

## Naming

- The callback/lambda-parameter rule from [engineering-principles](../engineering-principles.md) applies to stream chains (`.map`/`.filter`/`.collect`/`Collectors.groupingBy`-style pipelines) just as strictly as to any other parameter.

## Control flow

- Prefer **guard clauses** over nested conditionals: check failure/exit conditions first and return or throw immediately, so the happy path reads top-to-bottom with no more than one level of nesting.

## No magic values

- Closed sets of options use `enum` — the role list (`SYS_ADMIN`, `ADMIN`, `MEDIC`, `SPECIAL`, `RECEPTION`, `DISPLAY`) is the canonical example in this project. Persisted/transmitted by name, never ordinal (see [engineering-principles](../engineering-principles.md)).

## Comments

- Doc-comment format: `/** ... */` Javadoc, per the same restraint rule as [engineering-principles](../engineering-principles.md) — multi-step stream pipelines and generic/abstract code qualify, trivial getters/mappers don't.

## Configuration & secrets

- `application.yml` plus environment-specific variants (`application-dev.yml`, `application-prod.yml`) hold **real, environment-specific values** — never committed with those values in place. Each variant beyond the base `application.yml` is `.gitignore`d.
- The `api` module's own `README.md` documents the expected config shape — every key the app needs, with placeholder values — so a developer (or agent) can copy it and fill in real local values without guessing. The actual local values for this machine's shared dev infra (Postgres/Redis/Keycloak) are recorded there too, since they're already known and not secret in any meaningful sense (a throwaway local dev stack) — see that README once it exists.
- Typed config via `@ConfigurationProperties`-annotated classes bound to a prefix, never `Environment.getProperty("some.key")` scattered through the codebase.

## Conventions

- Endpoint routes, config keys, claim types, cache keys: named constants, never magic strings.
- **`snake_case` JSON on the wire** (`spring.jackson.property-naming-strategy: SNAKE_CASE`), per [rest-api-design](../rest-api-design.md). DTO fields themselves stay camelCase (normal Java convention) — the naming strategy converts at the wire boundary.
- Enums serialize by name — Jackson's default, never overridden to ordinal.
- DTOs (`record`s, typically) are explicit and separate from JPA `@Entity` classes — never expose an entity directly through the API.
- **Every endpoint gets its own explicit path** on the `@GetMapping`/`@PostMapping`/etc. annotation (e.g. `@GetMapping("/{id}")`), never left bare relying on the class-level `@RequestMapping` alone. Method names match what they do (`getPatientById`, never `get2`/`handle`).
- Response `Location` URIs (after a `POST`) via `ServletUriComponentsBuilder` or a named route helper, never hand-concatenated strings.

## API documentation & versioning

See [rest-api-design](../rest-api-design.md) for the mandate (every endpoint documented via OpenAPI, versioned via the URL path, no exceptions either way).

- **springdoc-openapi** (`springdoc-openapi-starter-webmvc-ui`) generates the OpenAPI document and serves Swagger UI. Every `@RestController` gets `@Tag`; every endpoint gets `@Operation` plus an `@ApiResponse` per response status it can actually return, including the ones mapped by the global exception handler.
- URI path versioning baked into the class-level `@RequestMapping("/api/v1/...")` — a breaking change is a new controller class (`PatientsV2Controller` → `/api/v2/patients`), never a version branch inside the same controller.

## Pagination & filtering

Per [rest-api-design](../rest-api-design.md) — every collection endpoint is paginated, no exceptions.

- Spring Data's `Pageable`/`Page<T>` (`page`, `page_size` query params via `@PageableDefault`) are the source, but mapped into the project's shared envelope DTO — never Spring's native `Page` JSON shape leaked onto the wire. The API surface's `page` stays 1-based; convert to Spring's 0-based `Pageable` internally.
- Filters become a Spring Data `Specification`/`Predicate` or a derived query method.
- The envelope DTO and the default/max page-size constants live once in `application` and are reused by every paginated endpoint.

## Authentication & authorization

- **Pure Spring Security — no external identity provider.** This project's stack is fixed and closed: React, Spring Boot, PostgreSQL, Redis, nothing else. No Keycloak, no Auth0, no third-party OIDC/OAuth2 provider, even though one happens to be running on this machine's shared dev infra for unrelated purposes — never reach for it.
- The backend issues and validates its own JSON Web Tokens: a login endpoint authenticates credentials against the `User` entity (password hashed with `BCrypt`/`PasswordEncoder`) and issues a self-signed JWT (Spring Security's own JWT support, or `nimbus-jose-jwt`/`java-jwt` — verify the current idiomatic choice against `docs.spring.io` before adding a dependency, per [sources-policy](../sources-policy.md)) carrying the user's id and `Role`. A `Filter` validates the bearer token on every subsequent request and populates the `SecurityContext` — no session, no server-side token store beyond what's needed for revocation/refresh if that's ever built.
- The `Role` enum (`domain`) is the only source of truth for roles — there's no external realm/claim mapping layer, the token's role claim *is* the enum value (by name, never ordinal).
- `@PreAuthorize` (method security) enforces `docs/PROJECT.md`'s role matrix per endpoint/use case — never authentication-only checks where the spec requires a specific role or resource-ownership check (e.g. a médico only reaching their own patients).

## Static analysis

Mandatory before considering any task done, per [engineering-principles](../engineering-principles.md)'s Definition of done:

- `./mvnw compile` — clean, no new compiler warnings.
- **Checkstyle** (`./mvnw checkstyle:check`) — must pass clean.
- SpotBugs/PMD may be added later as additional, non-blocking checks on top of these two — not a substitute for them.

## Data access

- **Spring Data JPA** (`JpaRepository`) with Hibernate as the provider. JPA annotations (`@Entity`, `@Table`, `@Column`) directly on entity classes. Table/column naming follows Postgres `snake_case`.
- **Schema changes never go through Hibernate auto-DDL.** `spring.jpa.hibernate.ddl-auto` is always `validate` in every environment, local dev included. **Flyway**, hand-written versioned SQL, is mandatory for every schema change:
  - Scripts live in `db/migration/` under the `api` module's `src/main/resources/`, named `V{number}__{description}.sql`, strictly sequential. Once shipped, a script is never edited — a later change is a new script.
  - Entity mappings describe a schema Flyway already created — they never generate one.

## Caching (Redis)

- Spring Boot's caching abstraction (`@Cacheable`/`@CacheEvict`, Redis as `CacheManager` via `spring-boot-starter-data-redis`) for key/value caching, or `RedisTemplate` directly for pub/sub or specific data structures (the likely future use: pushing real-time queue updates to `display` screens).
- Every cached entry has an explicit TTL. Redis is a cache, never a system of record — nothing lives there that doesn't also exist, or can't be rebuilt, in Postgres.

## Validation

- **Bean Validation** (`jakarta.validation.constraints`) directly on request DTOs, combined with `@Valid` on the controller parameter — the idiomatic Spring Boot default, used even though validation ends up on the DTO rather than a separate validator class.
- Cross-field checks or rules needing a repository lookup: a custom `@Constraint`/`ConstraintValidator`, or a small dedicated service-layer method invoked before the write — never ad-hoc `if` checks scattered through controller code.

## Request flow

- No mediator library. `@RestController` classes inject `@Service` beans directly via constructor injection (Spring's own DI container).

## Error handling & testing

See [error-handling](error-handling.md) and [testing](testing.md).
