# Architecture Principles — Backend (ASP.NET Core)

Stack-specific layer on top of [engineering-principles](../engineering-principles.md) — read that first.

## Clean Architecture, mandatory multi-project

`clinix-core-server` uses **Clean Architecture**, enforced physically via **one `.csproj` per layer**, not folders inside a single project — not a judgment call, this is the fixed layout for this project. This pairs with **Controllers** (never Minimal APIs — see [coding-standards.md](coding-standards.md)):

```text
clinix-core-server/
  ClinixCore.sln
  src/
    Domain/                # .csproj — entities, value objects, domain events, repository interfaces. No project references — zero framework deps.
    Application/            # .csproj — use cases/services, DTOs, validation. References: Domain.
    Infrastructure/         # .csproj — EF Core, repository implementations, Postgres, Redis, DbUp migrations. References: Application, Domain.
    Api/                     # .csproj — Controllers (in a Controllers/ folder), DI composition root, middleware. The only executable/publishable project. References: Infrastructure, Application, Domain.
  tests/
    Domain.Tests/
    Application.Tests/
    Infrastructure.Tests/
    Api.Tests/
```

If `Domain.csproj` has no `<ProjectReference>` to `Infrastructure`, code in `Domain` physically cannot reference it — the build fails, it's not a review catch. `Domain`/`Application` end up with zero ASP.NET Core/EF Core in their dependency graph, so they're unit-testable with nothing spun up at all.

## Controllers, explicitly

Every endpoint lives in a `Controllers/` folder under `Api` — a `[ApiController]` class with attribute routing. Never a Minimal API (`app.MapGet(...)` style) — this project has no secondary "which style" decision to make per endpoint.

## Dependency direction

- Business/domain logic never depends on ASP.NET Core, EF Core, or infrastructure details. Infrastructure (EF Core repositories, Redis access, external services) implements interfaces defined by `Domain`/`Application`, never the other way around.
- **Always depend on an interface, from the first implementation** — testability alone justifies it, no carve-out for "there's only one implementation today." This applies in particular to anything that talks to Postgres or Redis.
- **Testability drives boundaries**: if a piece of logic (e.g. appointment-slot calculation from a médico's schedule, or the consultation-queue state transitions) can't be unit-tested without a database or the ASP.NET Core host, the boundary is wrong — that kind of delicate business rule belongs in `Domain`/`Application` as plain C#, not mixed into a controller or a class that also does persistence.
- **Wrap external systems behind a boundary**: nothing outside `Infrastructure` ever sees a raw EF Core entity, a Postgres-specific type, or Redis's own client shape — `Domain`/`Application` work with a type this app owns, converted at the edge.
- **Make invalid states unrepresentable**: e.g. a médico's optional consultorio number being present is what makes them eligible for a `display` pasillo assignment (per `docs/PROJECT.md`) — model that as a type-level distinction where it matters, rather than a nullable field every consumer has to re-check.

## Consistency

Every project respects the same Domain/Application/Infrastructure/Api boundaries — no project skips a layer "because it's simple." The empty-project/empty-folder rule from [engineering-principles](../engineering-principles.md) applies here too: a project or folder is created only when it gets its first file.

## Organize by feature, with matching names across layers — so the codebase orients at a glance

Within each project, group files by the feature/concept they belong to (e.g. `Users`, `Appointments`), not by technical kind (no `Services/`, `Dtos/`, `Exceptions/` junk-drawer folders holding every feature's files mixed together). The same feature name recurs across every layer it touches, so following one concept from the API down to the database is a matter of pattern-matching a folder/file name, never a search:

```text
Domain/Users/{User,Role,IUserRepository,EmailAlreadyRegisteredException}.cs
Application/Users/{UserCreationService,CreateUserRequest,CreateUserResponse}.cs
Infrastructure/Users/{UserRepository,UserEntityConfiguration}.cs
Api/Controllers/UsersController.cs
```

This is what makes "I want to go change how user creation works" resolve immediately to a small, predictable set of files instead of a hunt — the goal behind this rule is literally "look at the tree, know where you are," not abstraction for its own sake. A feature gets its own folder once it has more than one file to group (a single-file concern, like the standalone `Role` enum, doesn't need a folder of its own just to look organized — that would be the same empty-scaffolding mistake as a project with no files).

