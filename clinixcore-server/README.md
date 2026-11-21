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
| `app.bootstrap.sys-admin.email` | `${SYS_ADMIN_EMAIL}` | `sysadmin@clinixcore.local` | Credentials for the very first `SYS_ADMIN` account, created once on startup if no user exists yet - see `api/bootstrap/SysAdminBootstrapRunner`. |
| `app.bootstrap.sys-admin.password` | `${SYS_ADMIN_PASSWORD}` | `ChangeMe123!` | Hashed via `PasswordHasher` before storage, never kept raw. |
| `app.security.jwt.secret` | `${JWT_SECRET}` | a throwaway local value, at least 32 bytes | This app's own locally-held HMAC (HS256) signing key for self-issued JWTs - never an external issuer/JWK-set endpoint. For any non-dev environment, generate it with a CSPRNG, e.g. `openssl rand -base64 32` - never a hand-picked phrase. |
| `app.security.jwt.expiration` | `${JWT_EXPIRATION:PT1H}` | — (uses the 1-hour default) | Access token lifetime, an ISO-8601 duration. |

`spring.jpa.hibernate.ddl-auto` is always `validate` — schema changes only ever go through Flyway migrations (`src/main/resources/db/migration/`, created once the first one is actually needed).

## Available commands

Run from `clinixcore-server/` (the Maven reactor root):

- `./mvnw compile` — compile every module.
- `./mvnw test` — run the test suite.
- `./mvnw checkstyle:check` — static analysis, must pass clean.
- `./mvnw dependency-check:check` — OWASP dependency vulnerability scan (NVD-backed, can take a while on first run).
- `./mvnw spring-boot:run -pl api -Dspring-boot.run.profiles=dev` — run the app locally against the shared dev infra.
- `./mvnw package` — build the runnable jar (`api/target/api-0.0.1-SNAPSHOT.jar`).

## API documentation

Swagger UI: `/swagger-ui.html` (redirects to `/swagger-ui/index.html`). OpenAPI document: `/v3/api-docs`.

## Security

Pure Spring Security, no external identity provider. `POST /api/v1/auth/login` authenticates
an email/password pair against the `users` table (BCrypt, strength 12, via `PasswordHasher`) and returns a
self-issued JWT (HS256, signed/verified with a locally-held key - `app.security.jwt.secret`,
see `api`'s `JwtConfig`). The token's `role` claim (the `Role` enum, by name) is mapped to a
`ROLE_<name>` authority, so `hasRole(...)`/`@PreAuthorize("hasRole(...)")` work directly against
it (`@EnableMethodSecurity` is on in `SecurityConfig`).

`/actuator/health` and `/actuator/info` are public (infra health checks); every other actuator
endpoint requires an authenticated `SYS_ADMIN`, per `docs/PROJECT.md`'s sys_admin observability
panel. Swagger UI/OpenAPI docs and the login endpoint are public; everything else requires
authentication.

Since `docs/PROJECT.md` only describes how `sys_admin` creates the first `admin`/`medic` - not
how the very first `sys_admin` itself comes to exist - `api/bootstrap/SysAdminBootstrapRunner`
creates exactly one `SYS_ADMIN` user on startup from `app.bootstrap.sys-admin.*`, but only while
no user exists yet; every later startup is a no-op.
