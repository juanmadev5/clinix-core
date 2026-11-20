# clinixcore-server

ClinixCore's backend. Spring Boot, multi-module Maven (`domain`/`application`/`infrastructure`/`api`), Java 25. See the root [README](../README.md) and [CLAUDE.md](../CLAUDE.md) for the project overview, and `docs/conventions/backend/` for the stack's own conventions.

## Modules

| Module | Depends on | Contains |
| --- | --- | --- |
| `domain` | nothing | Entities, value objects, repository interfaces. No Spring/JPA on its classpath. |
| `application` | `domain` | Use cases/services, DTOs, validation. |
| `infrastructure` | `application`, `domain` | Spring Data JPA repositories, Flyway, Redis, external services. |
| `api` | `infrastructure`, `application`, `domain` | `@RestController`s, Spring configuration/DI, filters. The only module that packages and runs the application. |

## Configuration

Config lives in `api/src/main/resources/`:

- `application.yml` — base config, committed. Environment-specific values are placeholders (`${ENV_VAR}`) resolved from the active profile or the process environment.
- `application-dev.yml` — the `dev` profile's real local values, **gitignored**, never committed. Create it yourself from the table below before running the app locally.

Run with the `dev` profile active, e.g. `./mvnw spring-boot:run -pl api -Dspring-boot.run.profiles=dev` (or `SPRING_PROFILES_ACTIVE=dev` as an environment variable), so `application-dev.yml` is picked up automatically.

### Config keys

Environment-specific connection details use a placeholder in the base file, resolved by the active profile. `clinixcore` (the Postgres schema name) is **not** environment-specific — it's a fixed project-wide decision (see `docs/conventions/local-environment.md`), so it's a literal value directly in the base `application.yml`, the same in every environment.

| Key (base `application.yml`) | Placeholder | Local dev value (`application-dev.yml`) | Notes |
| --- | --- | --- | --- |
| `spring.datasource.url` | `${DB_URL}` | `jdbc:postgresql://localhost:5432/postgres` | Shared local Postgres, see `docs/conventions/local-environment.md`. |
| `spring.datasource.username` | `${DB_USERNAME}` | `admin` | |
| `spring.datasource.password` | `${DB_PASSWORD}` | `admin` | Throwaway local dev credential, not a real secret. |
| `spring.jpa.properties.hibernate.default_schema` | `clinixcore` (literal) | — | Dedicated schema inside the shared `postgres` database — not a separate database. |
| `spring.flyway.schemas` | `clinixcore` (literal) | — | Same schema as above; Flyway creates it on first run. |
| `spring.data.redis.host` | `${REDIS_HOST}` | `localhost` | Shared local Redis, no auth configured. |
| `spring.data.redis.port` | `${REDIS_PORT}` | `6379` | |

`spring.jpa.hibernate.ddl-auto` is always `validate` — schema changes only ever go through Flyway migrations (`src/main/resources/db/migration/`, created once the first one is actually needed).

## Available commands

Run from `clinixcore-server/` (the Maven reactor root):

- `./mvnw compile` — compile every module.
- `./mvnw test` — run the test suite.
- `./mvnw checkstyle:check` — static analysis, must pass clean.
- `./mvnw spring-boot:run -pl api -Dspring-boot.run.profiles=dev` — run the app locally against the shared dev infra.
- `./mvnw package` — build the runnable jar (`api/target/api-0.0.1-SNAPSHOT.jar`).

## API documentation

Swagger UI: `/swagger-ui.html` (redirects to `/swagger-ui/index.html`). OpenAPI document: `/v3/api-docs`.

## Security

Current `SecurityFilterChain` (`api`'s `SecurityConfig`) permits every request — this is temporary scaffolding, not the real access-control model. The actual plan is a self-issued-JWT setup built entirely on Spring Security (login endpoint, `User`/`Role`-backed authentication, bearer-token filter, `@PreAuthorize` per `docs/PROJECT.md`'s role matrix) — not yet built.
