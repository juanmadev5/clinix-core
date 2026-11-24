# clinix-core-server

ASP.NET Core backend for ClinixCore. Multi-project Clean Architecture solution (`Domain`/`Application`/`Infrastructure`/`Api`) — see [docs/conventions/backend/architecture-principles.md](../docs/conventions/backend/architecture-principles.md).

## Prerequisites

- .NET SDK 10.x.
- The shared local dev infra (Postgres, Redis) already running — see [docs/conventions/local-environment.md](../docs/conventions/local-environment.md). This project does not start or own that infra.

## Running

```bash
dotnet run --project src/Api/ClinixCore.Api.csproj
```

- OpenAPI document: `GET /openapi/v1.json` (Development only).
- Interactive API reference (Scalar): `GET /scalar/v1` (Development only).
- Liveness/readiness: `GET /health` — reports Postgres and Redis connectivity. Public, unauthenticated, no infrastructure detail.

## Commands

- `dotnet build ClinixCore.sln` — build, with Roslyn analyzers.
- `dotnet format ClinixCore.sln --verify-no-changes` — style/`.editorconfig` check.
- `dotnet test ClinixCore.sln` — runs every test project under `tests/`.

## Authentication

Self-issued JWT, no external identity provider — see [docs/conventions/backend/coding-standards.md](../docs/conventions/backend/coding-standards.md)'s Authentication & authorization section.

- `POST /api/v1/auth/login` — body `{"email": "...", "password": "..."}`, returns `{"access_token": "..."}` on success. `401` (`code: INVALID_CREDENTIALS`) for an unknown email or a wrong password — both cases pay the same password-hashing cost and return the identical response, so a caller can't enumerate registered emails. `400` (`code: VALIDATION_FAILED`) for a malformed request. `429` (`code: RATE_LIMIT_EXCEEDED`) past 10 requests per minute per caller IP — unauthenticated credential guesses aren't throttled by password-hashing cost alone.
- Role-gated endpoints check `[Authorize(Roles = "...")]` against the token's role claim, which is the `Role` enum value by name (`SysAdmin`, `Admin`, `Medic`, `Special`, `Reception`, `Display`).
- **Email lookup is case-insensitive.** Every email this app writes is lowercased before it's stored, and every lookup (login, duplicate-email check on creation) lowercases its input the same way before comparing — see `ClinixCore.Domain.Users.EmailNormalizer`. This is an app-level normalization, not a database-level `citext` column: it needs no schema change, no Postgres extension on the shared instance, and the existing plain `varchar` unique index already enforces uniqueness correctly as long as every writer normalizes first.

### Bootstrapping the first sys_admin

Per `docs/PROJECT.md` §2 and the root `CLAUDE.md`, the first `sys_admin` account is **never auto-provisioned** by the running application — an operator creates it manually, once, ever:

1. Hash the chosen password with the exact same BCrypt configuration (work factor 12) the running app verifies logins against, using the app's own `hash-password` CLI mode (prints the hash and exits immediately, without starting the web host):

   ```bash
   dotnet run --project src/Api/ClinixCore.Api.csproj -- hash-password "the-chosen-password"
   ```

2. Run the following SQL directly against Postgres, in the `clinixcore` schema (column list matches `src/Infrastructure/db/migration/V001__create_users_table.sql` exactly). **The email must already be lowercase** — this manual insert bypasses the app's own write path, which is where lowercasing normally happens:

   ```sql
   INSERT INTO clinixcore.users (id, email, password_hash, role, created_by)
   VALUES (gen_random_uuid(), 'sysadmin@example.com', '<hash printed in step 1>', 'SysAdmin', NULL);
   ```

   `created_by` is `NULL` only for this one row — every other account traces back to the account that created it.

### Creating accounts

`POST /api/v1/users` — body `{"email": "...", "password": "...", "role": "..."}`, returns `201` with the created account's id/email/role on success. Requires a valid JWT; which requested `role` an acting user may create follows `docs/PROJECT.md` §2's hierarchy exactly, enforced by `ClinixCore.Application.Users.UserCreationService`:

| Acting role | May create | Extra condition |
| --- | --- | --- |
| `sys_admin` | `admin` or `medic` | Only once, ever, system-wide (no non-`sys_admin` account exists yet) — whichever of the two is created first fixes the institution as "clinic" or "independent médico". |
| `admin` | `medic`, `reception`, or `display` | None. |
| `medic` | `special` | Only while no `admin` account exists anywhere — this is how "independent médico" mode is derived, with no separate settings table. |
| `reception`, `display`, `special` | *(none)* | Can never create an account. |

The permission check always runs before the duplicate-email check, so a `403` (`code: USER_CREATION_NOT_ALLOWED`) never reveals whether the requested email is already registered. A duplicate email among those actually allowed to be created returns `409` (`code: EMAIL_ALREADY_REGISTERED`). `400` (`code: VALIDATION_FAILED`) for a malformed request (invalid email, password under 8 or over 72 characters, or an unrecognized `role`). `429` (`code: RATE_LIMIT_EXCEEDED`) past 10 requests per minute per caller IP — the same limit as `POST /api/v1/auth/login`, but tracked as its own independent counter, not shared with it.

### Specialties

There's no global/fixed specialty catalog — each institution defines its own, enforced by `ClinixCore.Application.Specialties.SpecialtyService`:

| Acting role | May create a specialty | Condition |
| --- | --- | --- |
| `admin` | Yes | Always (clinic mode). |
| `medic` | Yes | Only while no `admin` account exists anywhere — the same institution-mode derivation used for user creation; this is how the one médico allowed to self-configure in independent mode is identified. |
| `sys_admin`, `reception`, `display`, `special` | No | Can never create a specialty. |

- `POST /api/v1/specialties` — body `{"name": "..."}`, returns `201` with the created specialty's id/name on success. Requires a valid JWT with role `admin` or `medic` (coarse check); the mode-derived rule above runs server-side regardless. The permission check always runs before the duplicate-name check, so a `403` (`code: SPECIALTY_CREATION_NOT_ALLOWED`) never reveals whether the requested name is already registered. `400` (`code: VALIDATION_FAILED`) for a malformed request (empty name, or over 100 characters). `429` (`code: RATE_LIMIT_EXCEEDED`) past 10 requests per minute per caller IP, tracked as its own independent counter.
- **Specialty names are deduplicated case-insensitively** — "Cardiología" and "cardiología" collide. A duplicate name returns `409` (`code: SPECIALTY_NAME_ALREADY_REGISTERED`). Unlike email, the specialty's stored `name` keeps the casing it was entered with; only the comparison used for deduplication is lowercased, backed by a case-insensitive unique index at the database level.
- `GET /api/v1/specialties` — paginated list, any of `admin`, `medic`, `reception` may call it (no finer-grained rule for a read). Query params `page` (1-based, default `1`) and `page_size` (default `20`, max `100`, clamped rather than rejected if out of range). Returns `200` with `{"items": [...], "page": 1, "page_size": 20, "total_count": ..., "total_pages": ...}`, each item shaped `{"specialty_id": "...", "name": "..."}`.

### Médico schedule and specialty enablement

Two médico-scoped resources, both full-replace (`PUT` replaces the entire collection, never incremental), enforced by `ClinixCore.Domain.Medics.MedicAccessGuard`, shared by both features since they follow the exact same permission rule:

| Who | May view (`GET`) | May configure (`PUT`) |
| --- | --- | --- |
| `admin` | Any médico. | Any médico, only while an admin account exists anywhere (clinic mode). |
| `medic` | Only themselves. | Only themselves, only while no admin account exists anywhere (independent mode) — the target id must equal the acting médico's own id, not just rely on there being only one médico possible. |
| any other role | No. | No. |

The permission check always runs first; only once it passes is the `{medic_id}` path parameter resolved. If it doesn't resolve to an existing account with role `medic`, the response is `404` (`code: MEDIC_NOT_FOUND`), not `403`. A disallowed view/configure attempt on an otherwise-valid médico returns `403` (`code: MEDIC_CONFIGURATION_NOT_ALLOWED`).

- `PUT /api/v1/medics/{medic_id}/schedule` — body `{"blocks": [{"day_of_week": "monday", "start_time": "09:00:00", "end_time": "13:00:00"}, ...]}`. A médico can have several blocks on the same day (e.g. a morning and an evening shift). `400` (`code: VALIDATION_FAILED`) if any block's `start_time` isn't strictly before its `end_time`. `400` (`code: SCHEDULE_BLOCK_OVERLAP`) if two blocks on the same day overlap — two blocks that are merely back-to-back (one starts exactly when the other ends) are not considered overlapping. An empty `blocks` array is valid and clears the médico's schedule. Returns `200` with the stored blocks, each shaped `{"block_id": "...", "day_of_week": "...", "start_time": "...", "end_time": "..."}`.
- `GET /api/v1/medics/{medic_id}/schedule` — paginated list of the médico's current schedule blocks. Query params `page` (1-based, default `1`) and `page_size` (default `20`, max `100`, clamped rather than rejected if out of range). Returns `200` with `{"items": [...], "page": 1, "page_size": 20, "total_count": ..., "total_pages": ...}`, each item shaped like the block objects above.
- `PUT /api/v1/medics/{medic_id}/specialties` — body `{"specialties": [{"specialty_id": "...", "consultation_duration_minutes": 30}, ...]}`. `400` (`code: VALIDATION_FAILED`) if `consultation_duration_minutes` is outside `5`-`240` (inclusive) for any entry, or if the same `specialty_id` appears more than once. `400` (`code: UNKNOWN_SPECIALTY`) if any `specialty_id` doesn't actually exist in the institution's own specialty list (see `POST /api/v1/specialties` above — there's no fixed catalog to validate against otherwise). An empty `specialties` array is valid and disables every specialty for that médico. Returns `200` with the stored enablements, each shaped `{"specialty_id": "...", "specialty_name": "...", "consultation_duration_minutes": ...}` — the name is included so a caller never needs a second call to `GET /api/v1/specialties` just to display it.
- `GET /api/v1/medics/{medic_id}/specialties` — paginated list of the médico's currently enabled specialties. Query params `page` (1-based, default `1`) and `page_size` (default `20`, max `100`, clamped rather than rejected if out of range). Returns `200` with `{"items": [...], "page": 1, "page_size": 20, "total_count": ..., "total_pages": ...}`, each item shaped like the enablement objects above.

### Patients

Basic patient identification only - full name, date of birth, and an optional contact phone. This is **not** the full historia clínica (diagnoses, prescriptions, allergies, antecedentes, adjuntos de estudios) - that's a separate, later feature; registering one here is simply the prerequisite every turno attaches to (`docs/PROJECT.md` §4).

Who may create/list patients is a flat, role-based rule, not institution-mode-derived like Specialties/médico configuration: `reception` registers patients in the clinic case (`docs/PROJECT.md` §2 grants it explicitly); `medic`/`special` do it in the independent case, since no `reception` account can ever exist there (it can only ever be created by an `admin`, which never exists in independent mode) yet turnos still require a patient to already exist. `admin`, `sys_admin`, and `display` can never create or list patients - kept consistent with `admin`/`sys_admin` never accessing patient data at all, even though a bare name/date of birth/phone isn't clinical data per se.

- `POST /api/v1/patients` - body `{"full_name": "...", "date_of_birth": "YYYY-MM-DD", "phone": "..."}`. Requires a valid JWT with role `reception`, `medic`, or `special`. `phone` is optional; `date_of_birth` is required and must not be in the future. Returns `201` with the registered patient's id/full name/date of birth/phone. `400` (`code: VALIDATION_FAILED`) for a malformed request (empty or over-200-character full name, missing or future date of birth, or a phone that doesn't pass a loose sanity format check - digits with an optional leading `+` and optional spaces/hyphens/parentheses, 7-20 characters total; not a full international phone-format validator). Two patients may share the same full name - there's no uniqueness constraint here.
- `GET /api/v1/patients` - paginated list, same roles as creation. Query params `page` (1-based, default `1`) and `page_size` (default `20`, max `100`, clamped rather than rejected if out of range). Returns `200` with `{"items": [...], "page": 1, "page_size": 20, "total_count": ..., "total_pages": ...}`, each item shaped like the registration response above, most recently registered patient first.

## Configuration

`src/Api/appsettings.json` is committed with placeholder values only. `src/Api/appsettings.Development.json` holds the real values for this machine's shared local dev infra and is gitignored — create it yourself on a fresh checkout using the shape and values below.

| Key | Purpose | Local dev value |
| --- | --- | --- |
| `ConnectionStrings:Postgres` | Npgsql connection string. The `Search Path` segment points EF Core/DbUp at this project's own schema, `clinixcore`, inside the shared `postgres` database — see [docs/conventions/local-environment.md](../docs/conventions/local-environment.md). | `Host=localhost;Port=5432;Database=postgres;Username=admin;Password=admin;Search Path=clinixcore` |
| `ConnectionStrings:Redis` | `StackExchange.Redis` connection string for both caching and the `/health` check. | `localhost:6379` |
| `Migrations:RunOnStartup` | Whether this process applies pending DbUp scripts (`Infrastructure`'s embedded `V{number}__{description}.sql` files) on startup. Enable on exactly one instance per environment. | `true` |
| `Jwt:SigningKey` | Symmetric key used to both sign and validate self-issued JWTs. Must be at least 32 bytes (256 bits) for HMAC-SHA256 — the app fails fast at startup otherwise. Generate your own rather than reusing another environment's. | *(generate your own, e.g. `openssl rand -base64 48`)* |
| `Jwt:Issuer` | `iss` claim value, validated on every request. | `clinix-core-server` |
| `Jwt:Audience` | `aud` claim value, validated on every request. | `clinix-core-clients` |
| `Jwt:ExpiryMinutes` | How long an issued access token stays valid. | `60` |

Example `appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=postgres;Username=admin;Password=admin;Search Path=clinixcore",
    "Redis": "localhost:6379"
  },
  "Migrations": {
    "RunOnStartup": true
  },
  "Jwt": {
    "SigningKey": "<generate your own>",
    "Issuer": "clinix-core-server",
    "Audience": "clinix-core-clients",
    "ExpiryMinutes": 60
  }
}
```
