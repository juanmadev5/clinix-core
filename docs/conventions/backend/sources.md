# Sources — Backend (ASP.NET Core)

Curated index of official documentation for this stack. What counts as a source, and how to add one not listed here: [sources-policy](../sources-policy.md).

## Official domains

`learn.microsoft.com` (ASP.NET Core, EF Core, any Microsoft-owned library) and each library's own docs domain below.

- Controllers / `[ApiController]`: <https://learn.microsoft.com/aspnet/core/web-api/> · DI overview: <https://learn.microsoft.com/aspnet/core/fundamentals/dependency-injection>
- JWT Bearer authentication: <https://learn.microsoft.com/aspnet/core/security/authentication/jwt-authn> · Policy-based authorization: <https://learn.microsoft.com/aspnet/core/security/authorization/policies>
- EF Core Fluent API / `IEntityTypeConfiguration<TEntity>`: <https://learn.microsoft.com/ef/core/modeling/> · interface reference: <https://learn.microsoft.com/dotnet/api/microsoft.entityframeworkcore.ientitytypeconfiguration-1>
- `Microsoft.AspNetCore.OpenApi`: <https://learn.microsoft.com/aspnet/core/fundamentals/openapi/overview> · `AddOpenApi`/`MapOpenApi`: <https://learn.microsoft.com/aspnet/core/fundamentals/openapi/aspnetcore-openapi>
- Scalar (`Scalar.AspNetCore`): <https://guides.scalar.com/scalar/scalar-api-references/net-integration>
- `Asp.Versioning`: getting started <https://dotnet.github.io/aspnet-api-versioning/getting-started.html> · URL versioning for MVC <https://dotnet.github.io/aspnet-api-versioning/aspnet-core/how-to/version-by-url.html>
- FluentValidation: <https://docs.fluentvalidation.net/en/latest/> · first validator: <https://docs.fluentvalidation.net/en/latest/start.html>
- xUnit: <https://xunit.net/> · getting started (v3): <https://xunit.net/docs/getting-started/v3/getting-started>
- Moq (the actively maintained `devlooped/moq` fork): <https://github.com/devlooped/moq> · quickstart: <https://github.com/devlooped/moq/wiki/Quickstart>
- **FluentAssertions — do not use.** v8+ requires a commercial license; this project uses xUnit's own built-in `Assert` instead (see [testing.md](testing.md)). Listed here only as a trap to avoid, not a source to follow.
- StackExchange.Redis: <https://github.com/StackExchange/StackExchange.Redis> · `IDistributedCache` + Redis: <https://learn.microsoft.com/aspnet/core/performance/caching/distributed>
- Testcontainers for .NET: <https://dotnet.testcontainers.org/> · Postgres module: <https://dotnet.testcontainers.org/modules/postgres/> · Redis module: <https://dotnet.testcontainers.org/modules/redis/>
- DbUp: <https://dbup.readthedocs.io/en/latest/> · `WithScriptsEmbeddedInAssembly`: <https://dbup.readthedocs.io/en/latest/more-info/script-providers/>
- Serilog: <https://serilog.net/>
- OpenTelemetry (.NET): <https://opentelemetry.io/docs/languages/dotnet/> · getting started: <https://opentelemetry.io/docs/languages/dotnet/getting-started/>
- Roslynator: <https://github.com/dotnet/roslynator> · SonarAnalyzer.CSharp: <https://github.com/SonarSource/sonar-dotnet> (rules: <https://rules.sonarsource.com/csharp/>)
- RFC 7807 (Problem Details — check whether RFC 9457, which obsoletes it, should be adopted instead): <https://www.rfc-editor.org/rfc/rfc7807>
- `BCrypt.Net-Next` (password hashing — MIT licensed, verify the exact version's license before pinning, same discipline as every other dependency): <https://github.com/BcryptNet/bcrypt.net>

Given this is a fresh ASP.NET Core project, **always verify exact package versions and current API shape against the live `learn.microsoft.com` reference** — never assume a method/package name from memory or an older tutorial.
