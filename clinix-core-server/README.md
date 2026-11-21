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
- Liveness/readiness: `GET /health` — reports Postgres and Redis connectivity.

## Commands

- `dotnet build ClinixCore.sln` — build, with Roslyn analyzers.
- `dotnet format ClinixCore.sln --verify-no-changes` — style/`.editorconfig` check.
- `dotnet test` — once a test project under `tests/` exists.

## Configuration

`src/Api/appsettings.json` is committed with placeholder values only. `src/Api/appsettings.Development.json` holds the real values for this machine's shared local dev infra and is gitignored — create it yourself on a fresh checkout using the shape and values below.

| Key | Purpose | Local dev value |
| --- | --- | --- |
| `ConnectionStrings:Postgres` | Npgsql connection string. The `Search Path` segment points EF Core/DbUp at this project's own schema, `clinixcore`, inside the shared `postgres` database — see [docs/conventions/local-environment.md](../docs/conventions/local-environment.md). | `Host=localhost;Port=5432;Database=postgres;Username=admin;Password=admin;Search Path=clinixcore` |
| `ConnectionStrings:Redis` | `StackExchange.Redis` connection string for both caching and the `/health` check. | `localhost:6379` |
| `Migrations:RunOnStartup` | Whether this process applies pending DbUp scripts (`Infrastructure`'s embedded `V{number}__{description}.sql` files) on startup. Enable on exactly one instance per environment. | `true` |

Example `appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=postgres;Username=admin;Password=admin;Search Path=clinixcore",
    "Redis": "localhost:6379"
  },
  "Migrations": {
    "RunOnStartup": true
  }
}
```
