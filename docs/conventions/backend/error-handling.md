# Error Handling & Logging — Backend (ASP.NET Core)

Stack-specific mechanism for [error-handling-principles](../error-handling-principles.md) — read that first.

## Exception handling

- **One `IExceptionHandler` implementation** (or one per exception category, if that's genuinely cleaner), registered via `AddExceptionHandler<T>()` + `app.UseExceptionHandler()` — the single place exceptions become HTTP responses. Never try/catch scattered per controller action.
- Responses follow **RFC 7807 `ProblemDetails`** (`AddProblemDetails()`, `Results.Problem(...)`) — consistently across every error response. Combined with [rest-api-design](../rest-api-design.md)'s stable-code requirement: include a project-defined machine-readable `code` (e.g. `PATIENT_NOT_FOUND`, `APPOINTMENT_SLOT_UNAVAILABLE`) in the body alongside the standard `ProblemDetails` fields.
- Domain/application errors are specific exception types defined in `Domain`/`Application` (e.g. `PatientNotFoundException`, `AppointmentSlotUnavailableException`), never a generic exception caught and stringly-typed.
- A validation failure's response/log projection carries only the field name and message — never the raw rejected value (a FluentValidation failure's `AttemptedValue` is exactly the kind of thing that must never reach a log line or response body, the same risk class as a raw exception message embedding a submitted password).

## Logging

- **Serilog** for structured logging; **OpenTelemetry** for tracing/metrics.
- Levels: `Error`/`Warning`/`Information`/`Debug`, per [error-handling-principles](../error-handling-principles.md)'s level guidance.
- Message templates with named properties (`Log.Information("User {UserId} created with role {Role}", userId, role)`), never string-interpolated messages.
- Every business-relevant event this project's `sys_admin` observability panel needs (security events, business actions, technical errors) is emitted as a structured log line through this mechanism.

## Correlation ID

Follows the `X-Correlation-Id` contract in [error-handling-principles](../error-handling-principles.md):

- Generated in middleware early in the pipeline when the client doesn't send one.
- Pushed into Serilog's log context (`LogContext.PushProperty("CorrelationId", id)`) for the request's lifetime.
