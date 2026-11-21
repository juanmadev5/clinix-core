# clinix-core-server

ASP.NET Core backend for ClinixCore. Multi-project Clean Architecture solution (`Domain`/`Application`/`Infrastructure`/`Api`) — see [docs/conventions/backend/architecture-principles.md](../docs/conventions/backend/architecture-principles.md).

## Prerequisites

- .NET SDK 10.x.
- The shared local dev infra (Postgres, Redis) already running — see [docs/conventions/local-environment.md](../docs/conventions/local-environment.md). This project does not start or own that infra.

## Running

```bash
dotnet run --project src/Api/ClinixCore.Api.csproj
```

- OpenAPI document: `GET /openapi/v1.json` (Development only).
- Interactive API reference (Scalar): `GET /scalar/v1` (Development only).
- Liveness/readiness: `GET /health` — reports Postgres and Redis connectivity. Public, unauthenticated, no infrastructure detail.

## Commands

- `dotnet build ClinixCore.sln` — build, with Roslyn analyzers.
- `dotnet format ClinixCore.sln --verify-no-changes` — style/`.editorconfig` check.
- `dotnet test ClinixCore.sln` — runs every test project under `tests/`.

## Authentication

Self-issued JWT, no external identity provider — see [docs/conventions/backend/coding-standards.md](../docs/conventions/backend/coding-standards.md)'s Authentication & authorization section.

- `POST /api/v1/auth/login` — body `{"email": "...", "password": "..."}`, returns `{"access_token": "..."}` on success. `401` (`code: INVALID_CREDENTIALS`) for an unknown email or a wrong password — both cases pay the same password-hashing cost and return the identical response, so a caller can't enumerate registered emails. `400` (`code: VALIDATION_FAILED`) for a malformed request.
- Role-gated endpoints check `[Authorize(Roles = "...")]` against the token's role claim, which is the `Role` enum value by name (`SysAdmin`, `Admin`, `Medic`, `Special`, `Reception`, `Display`).

### Bootstrapping the first sys_admin

Per `docs/PROJECT.md` §2 and the root `CLAUDE.md`, the first `sys_admin` account is **never auto-provisioned** by the running application — an operator creates it manually, once, ever:

1. Hash the chosen password with the exact same BCrypt configuration (work factor 12) the running app verifies logins against, using the app's own `hash-password` CLI mode (prints the hash and exits immediately, without starting the web host):

   ```bash
   dotnet run --project src/Api/ClinixCore.Api.csproj -- hash-password "the-chosen-password"
   ```

2. Run the following SQL directly against Postgres, in the `clinixcore` schema (column list matches `src/Infrastructure/db/migration/V001__create_users_table.sql` exactly):

   ```sql
   INSERT INTO clinixcore.users (id, email, password_hash, role, created_by)
   VALUES (gen_random_uuid(), 'sysadmin@example.com', '<hash printed in step 1>', 'SysAdmin', NULL);
   ```

   `created_by` is `NULL` only for this one row — every other account traces back to the account that created it.

## Configuration

`src/Api/appsettings.json` is committed with placeholder values only. `src/Api/appsettings.Development.json` holds the real values for this machine's shared local dev infra and is gitignored — create it yourself on a fresh checkout using the shape and values below.

| Key | Purpose | Local dev value |
| --- | --- | --- |
| `ConnectionStrings:Postgres` | Npgsql connection string. The `Search Path` segment points EF Core/DbUp at this project's own schema, `clinixcore`, inside the shared `postgres` database — see [docs/conventions/local-environment.md](../docs/conventions/local-environment.md). | `Host=localhost;Port=5432;Database=postgres;Username=admin;Password=admin;Search Path=clinixcore` |
| `ConnectionStrings:Redis` | `StackExchange.Redis` connection string for both caching and the `/health` check. | `localhost:6379` |
| `Migrations:RunOnStartup` | Whether this process applies pending DbUp scripts (`Infrastructure`'s embedded `V{number}__{description}.sql` files) on startup. Enable on exactly one instance per environment. | `true` |
| `Jwt:SigningKey` | Symmetric key used to both sign and validate self-issued JWTs. Any sufficiently long random string for local dev; generate your own rather than reusing another environment's. | *(generate your own, e.g. `openssl rand -base64 48`)* |
| `Jwt:Issuer` | `iss` claim value, validated on every request. | `clinix-core-server` |
| `Jwt:Audience` | `aud` claim value, validated on every request. | `clinix-core-clients` |
| `Jwt:ExpiryMinutes` | How long an issued access token stays valid. | `60` |

Example `appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=postgres;Username=admin;Password=admin;Search Path=clinixcore",
    "Redis": "localhost:6379"
  },
  "Migrations": {
    "RunOnStartup": true
  },
  "Jwt": {
    "SigningKey": "<generate your own>",
    "Issuer": "clinix-core-server",
    "Audience": "clinix-core-clients",
    "ExpiryMinutes": 60
  }
}
```
