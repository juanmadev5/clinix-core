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
- **Always depend on an interface, from the first implementation.** This is what makes the mock-now/swap-to-real-fetch-later plan below actually work: a hook depends on a `PatientsService` interface; today's implementation returns mock data, the real `fetch`-based implementation that lands once the backend contract is ready satisfies the exact same interface, so nothing above the service layer changes.
- **Testability drives boundaries**: if a business rule can't be unit-tested without rendering a component or hitting a real network call, the boundary is wrong.

## Mocking during the backend-parallel phase

`clinix-core-server` and `clinix-core-web` are being built in parallel for now (see root `CLAUDE.md`'s "Development order"). This is a deliberate, temporary phase, not a permanent architecture choice — the mock layer described here is engineered to be thrown away cleanly, not patched over later:

- Every feature's `services/` folder exposes an interface (e.g. `IPatientsService`) with one method per backend endpoint the feature needs, matching each endpoint's real documented request/response shape (field names, status codes, error codes) from that backend feature's own `clinix-core-server/README.md` section — not an invented, convenient shape.
- `types/` has two layers: a `Dto` type mirroring the backend's exact wire format (snake_case field names, exactly as the backend actually serializes — e.g. `patient_id`, `document_id`), and a view model (camelCase, UI-shaped) the rest of the feature actually renders. A small mapper function converts one to the other at the service boundary — components and hooks never see a `Dto` directly.
- Today's implementation of each service interface returns realistic, varied mock data (several records, not just one happy-path fixture; include at least one of every error/edge case the backend README documents for that endpoint) from an in-memory fixture, with an artificial small delay to mimic real network latency (so loading states aren't just decoration that never shows).
- When the real backend endpoint is ready, the swap is: write a new class satisfying the same interface, using the shared API client (see [error-handling.md](error-handling.md)), and change one line of dependency wiring — no component, hook, or type changes.

## Consistency

Every feature respects the same `components/hooks/services/types` shape — no feature skips a piece "because it's simple." Don't mix this with Clean Architecture-style layering in one feature and Vertical Slice in another.
