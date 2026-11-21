# Sources

Official documentation consulted for topics not already covered by a stack's own `sources.md` (see [conventions/sources-policy.md](conventions/sources-policy.md)). Backend/ASP.NET Core's curated index lives at [conventions/backend/sources.md](conventions/backend/sources.md) — this file only adds what that one doesn't.

## AspNetCore.HealthChecks.NpgSql / AspNetCore.HealthChecks.Redis

- Project repo (Xabaril/AspNetCore.Diagnostics.HealthChecks) — `AddNpgSql`/`AddRedis` extension method signatures: https://github.com/Xabaril/AspNetCore.Diagnostics.HealthChecks/tree/master/src/HealthChecks.NpgSql and https://github.com/Xabaril/AspNetCore.Diagnostics.HealthChecks/tree/master/src/HealthChecks.Redis

## DbUp-PostgreSQL

- `PostgresqlDatabase(connectionString, schema)` overload (sets the journal table's schema) — source: https://github.com/DbUp/dbup-postgresql/blob/main/src/dbup-postgresql/PostgresqlExtensions.cs

## NuGet license verification

- Per-version license metadata for every package added in this task (`Npgsql.EntityFrameworkCore.PostgreSQL`, `dbup-postgresql`, `Microsoft.Extensions.Caching.StackExchangeRedis`, `AspNetCore.HealthChecks.NpgSql`, `AspNetCore.HealthChecks.Redis`, `Scalar.AspNetCore`, `Serilog.AspNetCore`, `Serilog.Sinks.Console`) — checked via the NuGet.org registration API (`https://api.nuget.org/v3-flatcontainer/{id}/{version}/{id}.nuspec`), per [conventions/dependency-management.md](conventions/dependency-management.md). All resolved to Apache-2.0, MIT, or the PostgreSQL license (all permissive, none commercial).
