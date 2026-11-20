# Architecture Principles — Backend (Spring Boot)

Stack-specific layer on top of [engineering-principles](../engineering-principles.md) — read that first.

## Clean Architecture, mandatory multi-module

`clinixcore-server` uses **Clean Architecture**, enforced physically via **one Maven module per layer**, not packages inside a single module — not a judgment call, this is the fixed layout for this project:

```text
clinixcore-server/
  pom.xml                  # parent POM, declares the four modules
  domain/
    pom.xml                # no dependency on the other modules — entities, value objects, repository interfaces
  application/
    pom.xml                # <dependency>: domain — use cases/services, DTOs, validation
  infrastructure/
    pom.xml                # <dependency>: application, domain — Spring Data JPA repositories, Redis, Keycloak/OAuth2 client bits, external services
  api/
    pom.xml                # <dependency>: infrastructure, application, domain — @RestController classes, Spring config/DI, filters.
                            # The only module that's actually packaged/run (spring-boot-maven-plugin's repackage goal lives here).
```

If `domain`'s `pom.xml` declares no dependency on `infrastructure`, code in `domain` physically cannot import from it — the build fails, it's not a review catch. `domain`/`application` end up with zero Spring/JPA in their classpath, so they're unit-testable with nothing spun up.

## Dependency direction

- Business/domain logic never depends on Spring, JPA, or infrastructure details. Infrastructure (Spring Data repositories, the Keycloak admin client, Redis access) implements interfaces defined by `domain`/`application`, never the other way around.
- **Always depend on an interface, from the first implementation** — testability alone justifies it, no carve-out for "there's only one implementation today." This applies in particular to anything that talks to Postgres, Redis, or Keycloak.
- **Testability drives boundaries**: if a piece of logic (e.g. appointment-slot calculation from a médico's schedule, or the consultation-queue state transitions) can't be unit-tested without a database or the Spring context, the boundary is wrong — that kind of delicate business rule belongs in `domain`/`application` as plain Java, not mixed into a `@Service` that also does persistence.
- **Wrap external systems behind a boundary**: Keycloak's token/claim shape, and any future external service, never leaks past the `infrastructure` module — `domain`/`application` work with a type this app owns (e.g. an `AuthenticatedUser` with a `Role`), converted at the edge from whatever Keycloak's JWT claims actually look like.
- **Make invalid states unrepresentable**: e.g. a médico's optional `consultorioNumber` being present is what makes them eligible for a `display` pasillo assignment (per `docs/PROJECT.md`) — model that as a type-level distinction where it matters (a `MedicWithRoom`/`MedicWithoutRoom` style split, or a dedicated check at the boundary that creates the assignment) rather than a nullable field every consumer has to re-check.

## Consistency

Every module respects the same domain/application/infrastructure/api boundaries — no module skips a layer "because it's simple." The empty-module rule from [engineering-principles](../engineering-principles.md) applies to Maven modules and packages alike: a module/package is created only when it gets its first class.
