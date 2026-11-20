# Error Handling & Logging — Backend (Spring Boot)

Stack-specific mechanism for [error-handling-principles](../error-handling-principles.md) — read that first.

## Exception handling

- **One `@RestControllerAdvice`** (in the `api` module) with `@ExceptionHandler` methods per exception type — the single place exceptions become HTTP responses. Never try/catch scattered per controller method.
- Responses follow **RFC 7807 `ProblemDetail`** (Spring's own support) — `type`, `title`, `status`, `detail`, `instance`, consistently, across every error response. Combined with [rest-api-design](../rest-api-design.md)'s stable-code requirement: include a project-defined machine-readable `code` (e.g. `PATIENT_NOT_FOUND`, `APPOINTMENT_SLOT_UNAVAILABLE`) in the body alongside the standard `ProblemDetail` fields.
- Domain/application errors are specific exception types defined in `domain`/`application` (e.g. `PatientNotFoundException`, `AppointmentSlotUnavailableException`), never a generic exception caught and stringly-typed.

## Logging

- **SLF4J + Logback** (Spring Boot default) for structured logging; **OpenTelemetry** (already a dependency) for tracing/metrics.
- Levels: `ERROR`/`WARN`/`INFO`/`DEBUG`, per [error-handling-principles](../error-handling-principles.md)'s level guidance.
- Parameterized log messages with named context via MDC (`MDC.put("patientId", patientId)`), never string-concatenated messages.
- Every business-relevant event this project's `sys_admin` observability panel needs (security events, business actions, technical errors) is emitted as a structured log line through this mechanism — the panel is built on top of these logs, not a separate parallel audit write path, unless a specific use case later needs queryable structured storage beyond what the log sink gives.

## Correlation ID

Follows the `X-Correlation-Id` contract in [error-handling-principles](../error-handling-principles.md):

- Generated in a `Filter` early in the chain when the client doesn't send one.
- Pushed into SLF4J's MDC (`MDC.put("correlationId", id)`) for the request's lifetime; cleared (`MDC.remove(...)`) at the end of the filter chain so it never leaks into an unrelated thread-pooled request.
