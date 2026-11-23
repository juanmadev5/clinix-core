# Coding Standards — Backend (ASP.NET Core)

Stack-specific additions to [engineering-principles](../engineering-principles.md) — read that first.

## Build tool

- The `dotnet` CLI, always — `dotnet build`, `dotnet test`, `dotnet run`, `dotnet publish`. `ClinixCore.sln` plus each project's own `.csproj` (per [architecture-principles](architecture-principles.md)) are the source of truth for references/packages.

## API style — Controllers only

Every endpoint is a `[ApiController]` class with attribute routing in `Api/Controllers/` — never a Minimal API. Routing lives in `Api` only.

## Naming

- Idiomatic C#: `PascalCase` for types/methods/properties, `camelCase` for locals/parameters, interfaces prefixed `I` (`IUserRepository`). The callback/lambda-parameter rule from [engineering-principles](../engineering-principles.md) applies to `.Select`/`.Where`/`.GroupBy`-style LINQ chains just as strictly as to any other parameter — no bare `x`/`e` when a descriptive name is one keystroke away.

## Control flow

- Prefer **guard clauses** over nested conditionals: check failure/exit conditions first and return or throw immediately, so the happy path reads top-to-bottom with no more than one level of nesting.
- **Avoid the ternary `?:` operator** per [engineering-principles](../engineering-principles.md) — prefer an explicit `if`/`else`. Only a trivial, single-line, no-nesting assignment gets a pass:

```csharp
  // Bad — nested ternary, has to be mentally unwound to read
  var statusLabel = user.Role == Role.SysAdmin
      ? "System Administrator"
      : user.Role == Role.Admin ? "Administrator" : "Staff";

  // Good — each branch is its own statement
  string statusLabel;
  if (user.Role == Role.SysAdmin)
  {
      statusLabel = "System Administrator";
  }
  else if (user.Role == Role.Admin)
  {
      statusLabel = "Administrator";
  }
  else
  {
      statusLabel = "Staff";
  }

  // Fine — trivial, single condition, no nesting
  var itemCountLabel = items.Count == 0 ? "none" : "some";
```

## No magic values

- Closed sets of options use `enum` — the role list (`SysAdmin`, `Admin`, `Medic`, `Special`, `Reception`, `Display`) is the canonical example in this project. Persisted/transmitted by name, never ordinal (see [engineering-principles](../engineering-principles.md)).

## Comments

- Doc-comment format: `///` (XML doc comments), per the same restraint rule as [engineering-principles](../engineering-principles.md) — multi-step LINQ pipelines and generic/abstract code (nested generics, reflection, expression trees) qualify, trivial properties/mappers don't.

## Configuration & secrets

- `appsettings.json` plus environment-specific variants (`appsettings.Development.json`) hold **real, environment-specific values** — never committed with those values in place. Each variant beyond the base `appsettings.json` is `.gitignore`d.
- The `Api` project's own `README.md` documents the expected config shape for both files — every key the app needs, with placeholder values — so a developer (or agent) can copy it and fill in real local values without guessing. The actual local values for this machine's shared dev infra (Postgres/Redis) are recorded there too, since they're already known and not secret in any meaningful sense (a throwaway local dev stack) — see [local-environment](../local-environment.md).
- `IOptions<T>` (bound from a config section) for configuration, never `IConfiguration["Some:Key"]` scattered through the codebase.

## Conventions

- Endpoint routes, config keys, claim types, cache keys: named constants, never magic strings.
- **`snake_case` JSON on the wire** — `JsonNamingPolicy.SnakeCaseLower` set as the global `PropertyNamingPolicy` via `AddControllers().AddJsonOptions(...)`, per [rest-api-design](../rest-api-design.md). DTO properties stay PascalCase (normal C# convention) — the naming policy converts at the wire boundary.
- Enums serialize as strings (`JsonStringEnumConverter`), never raw ints.
- DTOs (`record`s, typically) are explicit and separate from EF Core entities — never expose an entity directly through the API.
- **Every action gets its own explicit route template** (`[HttpGet("{id}")]`), never left bare relying on the class-level `[Route("api/[controller]")]` alone. Reference actions via `nameof()` (`CreatedAtAction(nameof(GetById), ...)`), compiler-checked, never a magic string.

## API documentation & versioning

See [rest-api-design](../rest-api-design.md) for the mandate (every endpoint documented via OpenAPI, versioned via the URL path, no exceptions either way).

- **`Microsoft.AspNetCore.OpenApi`** (`AddOpenApi()`/`app.MapOpenApi()`, built into the SDK) generates the OpenAPI document; **Scalar** (`Scalar.AspNetCore`, `app.MapScalarApiReference()`) serves the interactive UI at `/scalar/v1` — not Swashbuckle, unless a project has a specific reason to keep it. `///` doc comments on every action plus `[ProducesResponseType]` per response status it can actually return, including the ones mapped by the global exception handler. `<GenerateDocumentationFile>true</GenerateDocumentationFile>` in `Api.csproj` so comments flow into the generated OpenAPI document.
- **`Asp.Versioning.Mvc`** + **`Asp.Versioning.Mvc.ApiExplorer`** (`AddApiExplorer(options => options.SubstituteApiVersionInUrl = true)`) — `[ApiVersion("1.0")]` on the controller, `[Route("api/v{version:apiVersion}/[controller]")]`. A breaking change is a new controller class (`UsersV2Controller` → `/api/v2/users`), never a version branch inside the same controller.

## Pagination & filtering

Per [rest-api-design](../rest-api-design.md) — every collection endpoint is paginated, no exceptions. The pagination request/response types and the default/max page-size constants live once in `Application` and are reused by every paginated endpoint.

## Authentication & authorization

- ASP.NET Core's own built-in authentication/authorization middleware is the framework — `Microsoft.AspNetCore.Authentication.JwtBearer` for token validation, policy-based `[Authorize]` for enforcement.
- **Identity provider: none — pure ASP.NET Core, self-issued JWT.** The backend issues and validates its own tokens against the `User`/`Role` data it owns in Postgres (password hashed via `BCrypt.Net-Next`, MIT-licensed) — no external OIDC/OAuth2 provider of any kind. The JWT Bearer handler validates against a locally-held signing key (`TokenValidationParameters.IssuerSigningKey`), not an external issuer/metadata endpoint.
- The `Role` enum (`Domain`) is the only source of truth for roles — the token's role claim *is* the enum value by name, never ordinal.
- `[Authorize(Roles = "...")]`/policy-based authorization enforces `docs/PROJECT.md`'s role matrix per endpoint/use case — never authentication-only checks where the spec requires a specific role or resource-ownership check (e.g. a médico only reaching their own patients).
- **No login-timing side-channel.** A login path that only hashes/compares a password when the email actually exists lets an attacker enumerate registered emails by response time. Always pay the same password-hashing cost on both the "unknown email" and "wrong password" paths — e.g. still call the real password hasher against a fixed dummy value when the user isn't found. Derive that dummy comparison from the real hasher at call time (`IPasswordHasher.Hash(dummyPassword)`), never a hardcoded placeholder hash string — a hardcoded placeholder silently desyncs the moment the hashing algorithm or its parameters change, which defeats the whole mitigation without any obvious symptom.
- **Health/diagnostics endpoints never leak infrastructure detail to unauthenticated callers.** Keep a basic liveness/readiness check public (`/health`, needed for infra checks and `env-runner`) with plain status output only — no DB vendor/version, no cache state, no filesystem paths. Anything with real diagnostic detail needs authentication, and prefers an explicit allow-list of what's exposed over a wildcard "everything," so a future config mistake fails closed instead of open.

## Static analysis

Mandatory before considering any task done, per [engineering-principles](../engineering-principles.md)'s Definition of done:

- `dotnet build` — Roslyn analyzers run by default on SDK-style projects; clean, no new warnings.
- `dotnet format --verify-no-changes` — style/`.editorconfig` compliance, must pass clean.
- Roslynator/SonarAnalyzer.CSharp may be added later as additional, non-blocking analyzer packages — not a substitute for the two commands above.

## Data access

- **EF Core** as the ORM/query layer, with **Fluent API** (`IEntityTypeConfiguration<T>` per entity) — never data annotations on entity classes, keeping persistence concerns out of the domain. Table/column naming follows Postgres `snake_case`, configured explicitly.
- **One `IEntityTypeConfiguration<T>` class per entity, named `{Entity}EntityConfiguration`, and nothing else in it.** Each configuration only maps that one entity's own keys/columns/relationships/indexes — never a shared "do everything" configuration class, and never configuration logic that reaches across entities. A reader should be able to open `UserEntityConfiguration.cs` and see the complete, self-contained mapping for `User` with nothing left to chase elsewhere.
- **One repository interface per aggregate, in `Domain`, named `I{Entity}Repository`** — plain methods describing what the use case actually needs (`FindByEmailAsync`, `ExistsByRoleAsync`), never a generic `IRepository<T>`/`ISpecification<T>` abstraction. A generic repository looks DRY but actually hides what each feature really queries for — the KISS/DRY tradeoff resolves toward the explicit, boring interface here.
- Repository implementations in `Infrastructure` stay thin: translate the interface's intent into an EF Core query/command and map to/from the domain type. If a repository method is doing real business logic (not just data shaping), that logic belongs in `Application`, not in `Infrastructure` — the repository's job is fetching/persisting, not deciding.
- **Schema changes never go through `dotnet ef migrations`/EF Core Migrations.** **DbUp** (`dbup-postgresql`), hand-written versioned SQL, is mandatory for every schema change:
  - Scripts live in `Infrastructure/db/migration/`, named `V{number}__{description}.sql` (zero-padded, e.g. `V001__...`), strictly sequential, embedded as assembly resources. Once shipped, a script is never edited — a later change is a new script.
  - Applied at startup via `DeployChanges.To.PostgresqlDatabase(...).WithScriptsEmbeddedInAssembly(...).WithTransactionPerScript()`, wrapped in a Postgres advisory lock so concurrent replicas don't race, gated behind a config flag so it can be disabled per environment.
  - EF Core's Fluent API configuration describes a schema DbUp already created — it never generates one. No `Migrations/` folder.

## Caching (Redis) — strategic, not reflexive

- **Caching is the exception, not the default.** Don't wrap a repository call or an endpoint in a cache "just in case it helps" — that's premature optimization with a real cost (a second source of truth to keep consistent, invalidate, and reason about). Add a cache only when there's a concrete, statable reason: the same data is read far more often than it changes, the underlying fetch is measurably expensive (a slow aggregate query, a join across several tables, an external call), or a specific real-time feature genuinely needs Redis's pub/sub rather than a point-in-time read (the planned future use: pushing live queue updates to `display` screens — that one's pub/sub, not key/value caching, and is justified by the feature itself, not a performance guess).
- Before adding a cache around something, be able to answer "what would actually be slow or expensive without this, and have I seen that, or am I guessing?" If the honest answer is "I'm guessing," don't add it yet — add it when a real access pattern justifies it, with a comment at the call site stating *why* this particular read is cached and the other reads of the same kind of data aren't (the non-obvious "why" that [engineering-principles](../engineering-principles.md)'s comment rule calls for).
- `Microsoft.Extensions.Caching.StackExchangeRedis` (`IDistributedCache`) for key/value caching, or `StackExchange.Redis` directly for pub/sub or specific data structures.
- Every cached entry has an explicit TTL. Redis is a cache, never a system of record — nothing lives there that doesn't also exist, or can't be rebuilt, in Postgres.

## Validation

- **FluentValidation**, one validator per request/command, decoupled from the DTO itself — verify the exact version's license before adding it (see [dependency-management](../dependency-management.md); FluentValidation itself is open-source, but always check the specific version being pinned, the same discipline that caught FluentAssertions v8+ requiring a commercial license for this project's test stack).

## Request flow

- No mediator library (no MediatR). Controllers inject `Application` services directly via constructor injection (ASP.NET Core's own DI container).

## Error handling & testing

See [error-handling](error-handling.md) and [testing](testing.md).
