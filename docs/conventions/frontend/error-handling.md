# Error Handling & Logging — Frontend (React)

Stack-specific additions to [error-handling-principles](../error-handling-principles.md) — read that first.

## API client & error normalization

- One shared API client wrapper (a `fetch` wrapper, or an `axios` instance with a response interceptor) is the single place a raw HTTP error gets caught and normalized into a common `AppError` type before it reaches a hook/component. Feature code consumes `AppError`, never a raw `Response`/`AxiosError`.
- `AppError` should carry the backend's own `code` field (e.g. `PATIENT_ACCESS_DENIED`, `VALIDATION_FAILED`) verbatim where available — every `clinix-core-server` error response already has one (see its README's error-handling conventions) — so the UI can branch on a stable code instead of parsing an English message.
- During the mock-data phase, a mock service implementation throws the same `AppError` shape for its documented error cases (role denial, validation failure, not-found, etc.) that the real backend call will eventually throw — this is part of what makes the swap a one-line change.

## Global error boundary

One top-level React Error Boundary (class component — no hook equivalent) wraps the app, rendering a fallback UI for any uncaught render-time error. It only catches render/lifecycle errors — errors inside event handlers or async code are caught at the source (the API client wrapper, or a local try/catch) and turned into UI state.

## Logging

**loglevel** — a leveled wrapper (`error`/`warn`/`info`/`debug`) around `console.*`, never a bare `console.log`. `debug`/`info` enabled in development, `warn`/`error` only in production builds. Per the backend's own standing rule (now inherited here): never log a password, token, or other sensitive field — this applies to request/response bodies logged for debugging too.

## Correlation ID

`clinix-core-server` already attaches an `X-Correlation-Id` to every response (self-issued if the caller didn't send one). The API client wrapper reads that response header and includes it in any client-side error log for that request, so a frontend error report can be traced to the exact backend request that caused it.
