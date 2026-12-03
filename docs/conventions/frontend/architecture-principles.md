# Architecture Principles — Frontend (React)

Stack-specific layer on top of [engineering-principles](../engineering-principles.md) — read that first.

## Vertical Slice, by feature — mirrors the backend's own organization

`clinix-core-web` uses **Vertical Slice**: organized by feature, each slice owning its own request→response path (components, hooks, services, types). This is the chosen default for this project specifically because `clinix-core-server`'s own backend features (`Specialties`, `Patients`, `Appointments`, `PatientAccess`, `Corridors`, `Queue`, ...) are already organized the same way — a frontend feature folder should map onto the backend feature it talks to by name, so "I want to change how specialties work" resolves to one slice on each side, not a hunt.

```text
clinix-core-web/
  src/
    shared/                # reusable components, hooks, utils with no feature-specific logic
    features/
      <feature>/            # e.g. specialties, patients, appointments, auth, queue
        components/
        hooks/               # business rules live here, not inline in JSX
        services/             # the feature's data layer — see "Mocking during the backend-parallel phase" below
        types/                # wire DTOs (match the backend's exact JSON shape) + view models (camelCase, UI-shaped)
```

- A folder is created only when it has its first real file — no empty scaffolding, per [engineering-principles](../engineering-principles.md).
- Function components only, no class components — the one documented exception is the global error boundary (see [error-handling.md](error-handling.md)), which has no hook equivalent.

## Dependency direction

- Business/domain logic never depends on React, the DOM, or infrastructure details. A feature's `hooks/` own the interface a `services/` implementation satisfies — not the other way around.
- **Always depend on an interface, from the first implementation.** A hook depends on a `PatientsService` interface, never the concrete `fetch`-based class directly — this is what keeps business logic testable in isolation (a test substitutes a fake implementation of the interface) without needing MSW/a real network call for every test.
- **Testability drives boundaries**: if a business rule can't be unit-tested without rendering a component or hitting a real network call, the boundary is wrong.

## Real integration against the backend's OpenAPI contract (mock-layer phase over)

The earlier backend-parallel phase (mocked services standing in for a not-yet-built backend) ended once `clinix-core-server` reached full functional scope — project-owner-confirmed. `clinix-core-web` now integrates against the real, running backend from the start of each feature; no new feature ever gets a throwaway mock service standing in for a real endpoint that already exists.

- `clinix-core-server` already generates its OpenAPI document via `Microsoft.AspNetCore.OpenApi` (`AddOpenApi()`), served (Development environment only) at `/openapi/v1.json` alongside a Scalar UI. This is the single source of truth for every request/response shape, status code, and error code — never hand-transcribe a shape from the README when the real spec is available.
- `clinix-core-web` generates its wire-format (`Dto`) types directly from that OpenAPI document via `openapi-typescript` (MIT, build-time dev dependency only — never a runtime dependency, nothing shipped to the browser depends on it) — see `clinix-core-web`'s own `package.json` script for the exact regeneration command, run against a locally-running Development-mode backend instance and committed as a generated file so a build never depends on a live server being reachable.
- `types/` still has two layers: the generated `Dto` (now machine-generated, never hand-written, so it can never drift from the real contract) and a hand-written view model (camelCase, UI-shaped) the rest of the feature actually renders. A small mapper function converts one to the other at the service boundary — components and hooks never see a `Dto` directly.
- Every feature's `services/` folder still exposes an interface (e.g. `IPatientsService`) with one method per backend endpoint the feature needs — this stays, since it's what keeps a hook/component ignorant of `fetch` details and is exactly what makes a feature unit-testable. The one (and from now on, only) implementation is a real one, using the shared API client (see [error-handling.md](error-handling.md)) against the real endpoint.
- **This does not remove mocking from tests.** [testing.md](testing.md)'s MSW-based network-level mocking for component/hook tests is unrelated to the retired production mock-service layer above and continues exactly as documented there.

## Consistency

Every feature respects the same `components/hooks/services/types` shape — no feature skips a piece "because it's simple." Don't mix this with Clean Architecture-style layering in one feature and Vertical Slice in another.
