# REST API Design

Used by `clinix-core-server` — not stack-specific, the concrete mechanism for each rule is in [backend/coding-standards.md](backend/coding-standards.md).

## Resources, not actions

URLs represent resources (nouns); the HTTP method expresses the action. `POST /appointments`, `DELETE /appointments/{id}` — never `POST /createAppointment`.

## Predictable URLs

One consistent plural-noun convention (`/patients`, never a mix with `/patient`). Consistent hierarchy: collection → identifier → sub-resource (`/hallways/{hallwayId}/rooms/{roomId}`) — never skip or reorder a level.

## HTTP methods mean what they say

`GET` read-only · `POST` create/non-idempotent action as a sub-resource · `PUT` full replace · `PATCH` partial update · `DELETE` remove. A retried `PUT`/`DELETE` must be safe to repeat.

## Status codes carry meaning

`200` read/update · `201` + `Location` header for creation · `204` action with nothing to return · `400` malformed request · `401`/`403` auth · `404` not found · `409` conflict (e.g. double-booking the same slot) · `422` semantically invalid · `500` unhandled failure.

## Consistent error responses

Every error, any endpoint, same shape: stable machine-readable `code`, human-readable `message`, and per-field detail for validation errors. See [backend/error-handling.md](backend/error-handling.md) for how this combines with RFC 7807 `ProblemDetail` in this stack.

## Query parameters for anything optional

The path identifies *which* resource; filtering/sorting/pagination/optional criteria are query params. `/appointments?status=pending&sort_by=date`, never `/appointments/status/pending/sortby/date`.

## Pagination and filtering — every collection endpoint, no exceptions

- `page` (1-based, default `1`) and `page_size` (project default/max — e.g. default `20`, max `100`).
- Always wrapped in the shared envelope, never a bare array:

```json
{ "items": [ ... ], "page": 1, "page_size": 20, "total_count": 137, "total_pages": 7 }
```

- Filters are named query params applied server-side before pagination.
- The envelope type and the default/max page-size constants are defined once (in `application`) and reused everywhere.

## Documented via OpenAPI — no exceptions

Every endpoint: summary/description, every response status it can actually return (success and error alike). Non-trivial DTO properties get a description too, with the same restraint as code comments — not mechanically on every field.

## Versioned via the URL path — no exceptions

`/api/v1/...`, never a query string or header. Additive changes stay on the current version; a breaking change is a new version (`v2`) kept alive alongside the old one until clients migrate.

## Consistent formats end to end

`snake_case` everywhere on the wire (body and query params alike). ISO 8601 UTC for every date/time. One envelope shape, applied consistently.
