# clinix-core-server

ASP.NET Core backend for ClinixCore. Multi-project Clean Architecture solution (`Domain`/`Application`/`Infrastructure`/`Api`) — see [docs/conventions/backend/architecture-principles.md](../docs/conventions/backend/architecture-principles.md).

## Prerequisites

- .NET SDK 10.x.
- Docker, to run this project's own Postgres/Redis (see "Running" below) — see [docs/conventions/local-environment.md](../docs/conventions/local-environment.md).

## Running

The simplest way to run the whole stack — Postgres, Redis, and this backend — is `docker compose up -d` from the **repo root** (not from here), see the root [README.md](../README.md). That's the recommended path for anyone who just needs the app running (QA, frontend development against a live backend, onboarding a fresh checkout).

For active backend development, it's faster to run this project directly with `dotnet run` and let .NET's own incremental build/hot reload do its thing, rather than rebuilding a Docker image on every change. That still needs Postgres/Redis up — bring up just those two services from the repo root first, then run this project directly:

```bash
# from the repo root
docker compose up -d postgres redis

# from clinix-core-server/
dotnet run --project src/Api/ClinixCore.Api.csproj
```

This profile's `appsettings.Development.json` (see "Configuration" below) points at the same Postgres/Redis containers the root compose starts, just reached on their host-published ports instead of by in-network service name.

- OpenAPI document: `GET /openapi/v1.json` (Development only).
- Interactive API reference (Scalar): `GET /scalar/v1` (Development only).
- Liveness/readiness: `GET /health` — reports Postgres and Redis connectivity. Public, unauthenticated, no infrastructure detail.
- Prometheus metrics: `GET /metrics` — see "Observability and logs" below.

## Commands

- `dotnet build ClinixCore.sln` — build, with Roslyn analyzers.
- `dotnet format ClinixCore.sln --verify-no-changes` — style/`.editorconfig` check.
- `dotnet test ClinixCore.sln` — runs every test project under `tests/`.

## Local distributed/HTTPS test harness

A second way to run this app, alongside (not instead of) the `dotnet run`/root-`docker compose` workflows above — `nginx` TLS termination in front of two replicas of this backend, to test things a single instance can't (a rate limit staying the *same* limit across more than one instance behind a load balancer, correct behavior behind a TLS-terminating reverse proxy). It's a testing tool, not a day-to-day dev environment, so it lives in its own top-level directory, sibling to this one: see [`distributed-harness/README.md`](../distributed-harness/README.md).

## Authentication

Self-issued JWT, no external identity provider — see [docs/conventions/backend/coding-standards.md](../docs/conventions/backend/coding-standards.md)'s Authentication & authorization section.

- `POST /api/v1/auth/login` — body `{"email": "...", "password": "..."}`, returns `{"access_token": "..."}` on success. `401` (`code: INVALID_CREDENTIALS`) for an unknown email, a wrong password, **or a deactivated account** — all three cases pay the same password-hashing cost and return the identical response, so a caller can't enumerate registered emails or detect that an existing account has been deactivated. `400` (`code: VALIDATION_FAILED`) for a malformed request. `429` (`code: RATE_LIMIT_EXCEEDED`) past 10 requests per minute per caller IP — unauthenticated credential guesses aren't throttled by password-hashing cost alone.
- **An account with a pending password reset can still log in with the fixed temporary password, but only for 3 minutes after the reset** — see "Resetting a forgotten/locked password" below. Past that window, the temporary password is rejected with the exact same `401`/`INVALID_CREDENTIALS` response as any other wrong password, so a caller can never tell "the window expired" apart from "that password was simply wrong". The real password hash is always checked either way (so the account's previous real password, if somehow still known, correctly fails too) — only a correct-and-still-within-window temporary password succeeds.
- A successful login always issues the same shape of token regardless of a pending password change — `must_change_password` is deliberately never a JWT claim, since a token can't be mutated once issued and this project has no revocation mechanism; see "Forced password change" below for how that's enforced instead.
- Role-gated endpoints check `[Authorize(Roles = "...")]` against the token's role claim, which is the `Role` enum value by name (`SysAdmin`, `Admin`, `Medic`, `Special`, `Reception`, `Display`).
- **Email lookup is case-insensitive.** Every email this app writes is lowercased before it's stored, and every lookup (login, duplicate-email check on creation) lowercases its input the same way before comparing — see `ClinixCore.Domain.Users.EmailNormalizer`. This is an app-level normalization, not a database-level `citext` column: it needs no schema change, no Postgres extension, and the existing plain `varchar` unique index already enforces uniqueness correctly as long as every writer normalizes first.

### Bootstrapping the first sys_admin

Per `docs/PROJECT.md` §2 and the root `CLAUDE.md`, the first `sys_admin` account is **never auto-provisioned** by the running application — an operator creates it manually, once, ever:

1. Hash the chosen password with the exact same BCrypt configuration (work factor 12) the running app verifies logins against, using the app's own `hash-password` CLI mode (prints the hash and exits immediately, without starting the web host):

   ```bash
   dotnet run --project src/Api/ClinixCore.Api.csproj -- hash-password "the-chosen-password"
   ```

2. Run the following SQL directly against Postgres, in the `clinixcore` schema (column list matches `src/Infrastructure/db/migration/V001__create_users_table.sql` plus `src/Infrastructure/db/migration/V007__add_name_to_users.sql` exactly). **The email must already be lowercase** — this manual insert bypasses the app's own write path, which is where lowercasing normally happens. **`role` must be the `Role` enum's PascalCase member name (`SysAdmin`), exactly as written below — never the API's snake_case wire value (`sys_admin`).** EF Core stores/reads this column by enum name, not by the API's JSON naming policy; inserting the wrong casing doesn't fail the `INSERT` itself, it silently corrupts the row and only surfaces later as an opaque `500` the first time anything reads it back:

   ```sql
   INSERT INTO clinixcore.users (id, first_name, last_name, email, password_hash, role, created_by)
   VALUES (gen_random_uuid(), 'System', 'Admin', 'sysadmin@example.com', '<hash printed in step 1>', 'SysAdmin', NULL);
   ```

   `created_by` is `NULL` only for this one row — every other account traces back to the account that created it.

### Creating accounts

`POST /api/v1/users` — body `{"first_name": "...", "last_name": "...", "email": "...", "password": "...", "role": "..."}`, returns `201` with the created account's id/first name/last name/email/role on success. Requires a valid JWT; which requested `role` an acting user may create follows `docs/PROJECT.md` §2's hierarchy exactly, enforced by `ClinixCore.Application.Users.UserCreationService`:

| Acting role | May create | Extra condition |
| --- | --- | --- |
| `sys_admin` | `admin` or `medic` | Only once, ever, system-wide (no non-`sys_admin` account exists yet) — whichever of the two is created first fixes the institution as "clinic" or "independent médico". |
| `admin` | `admin`, `medic`, `reception`, or `display` | None. `admin`→`admin` is a deliberate, project-owner-confirmed extension beyond the spec's literal wording — a real hospital needs more than one admin account. |
| `medic` | `special` | Only while no `admin` account exists anywhere — this is how "independent médico" mode is derived, with no separate settings table. |
| `reception`, `display`, `special` | *(none)* | Can never create an account. |

The permission check always runs before the duplicate-email check, so a `403` (`code: USER_CREATION_NOT_ALLOWED`) never reveals whether the requested email is already registered. A duplicate email among those actually allowed to be created returns `409` (`code: EMAIL_ALREADY_REGISTERED`). `400` (`code: VALIDATION_FAILED`) for a malformed request (empty or over-100-character first/last name, invalid email, password under 8 or over 72 characters, or an unrecognized `role`). `429` (`code: RATE_LIMIT_EXCEEDED`) past 10 requests per minute per caller IP — the same limit as `POST /api/v1/auth/login`, but tracked as its own independent counter, not shared with it.

### Listing accounts

`GET /api/v1/users` — paginated list, enforced by `ClinixCore.Application.Users.UserListingService`. Query params `role` (e.g. `?role=Reception`, matching the `Role` enum's own member name) and `is_active` (`true`/`false`), both optional, plus `page`/`page_size` as every other paginated endpoint. Returns `200` with `{"items": [...], "page": 1, "page_size": 20, "total_count": ..., "total_pages": ...}`, each item shaped `{"user_id": "...", "first_name": "...", "last_name": "...", "email": "...", "role": "...", "is_active": ..., "created_by": "..." | null}`, ordered alphabetically by last/first name.

Which accounts an acting role actually sees is restricted per `docs/PROJECT.md` §2's privacy rule — a stricter scope than account creation's own role hierarchy above, since this is about *visibility*, not permission to act:

| Acting role | Sees |
| --- | --- |
| `admin` | Every account, unrestricted. |
| `sys_admin` | Only accounts it itself created (`created_by` = its own id) — at most one in practice under the one-time-account rule, but enforced as a general filter, not a hardcoded "at most one" check. |
| `medic` | Only the `special` accounts it itself created. A `role` query param other than `special` is silently overridden to `special` rather than combined, since that's the only role a medic can ever be shown. |
| `reception`, `display`, `special` | *(none — `403`)* |

### Deactivating/reactivating accounts

Accounts are never hard-deleted — only deactivated — so an account's history (who it created, who created it) survives for audit purposes, per `docs/PROJECT.md` §6. Enforced by `ClinixCore.Application.Users.UserDeactivationService`, which reuses the same role hierarchy as account creation (`ClinixCore.Domain.Users.UserRoleHierarchy`) but *without* creation's own one-time-ever (`sys_admin`) or "no admin account exists anywhere" (`medic`) gates — those gates are about which **new** account may come into existence, not about acting on one that already exists:

| Acting role | May deactivate/reactivate |
| --- | --- |
| `sys_admin` | Any `admin` or `medic` account. |
| `admin` | Any `admin`, `medic`, `reception`, or `display` account. |
| `medic` | Any `special` account. |
| `reception`, `display`, `special` | *(none)* |

**Self-deactivation/reactivation is never allowed**, regardless of role, so an acting user can never lock themselves out — or accidentally flip their own state — with no one else able to reverse it. This also means two different `admin` accounts can deactivate/reactivate each other, but neither can touch their own.

**Step-up re-authentication when an `admin` acts on another `admin`.** With `admin`→`admin` allowed (see "Creating accounts" above), a single leaked `admin` bearer token alone would otherwise be enough to instantly deactivate/reactivate any other `admin` account — a capability that used to be `sys_admin`-only. Enforced in `ClinixCore.Application.Users.UserActionTargetResolver`, shared verbatim by deactivate/reactivate/reset-password below: when, and only when, the acting user's role is `admin` **and** the resolved target's role is also `admin`, the request body must carry the acting user's own current password (`{"current_password": "..."}`), verified against the acting user's own stored hash — **not** the target's. Missing and wrong are rejected identically, the same `401`/`code: INVALID_CREDENTIALS` shape login/change-password already use for a failed credential check, so this never introduces a new error code or an enumeration-adjacent distinction between "you forgot to send it" and "you sent the wrong one". Every other acting-role/target-role pair (`sys_admin`→`admin`/`medic`, `admin`→`medic`/`reception`/`display`, `medic`→`special`) is entirely unaffected — the body stays optional and ignored for all of them.

- `PUT /api/v1/users/{user_id}/deactivate` — body optional: `{"current_password": "..."}`, required only for `admin`-on-`admin` (see above). `403` (`code: USER_STATUS_CHANGE_NOT_ALLOWED`) if the acting role doesn't outrank the target's role, or if the target is the acting user's own account. `404` (`code: USER_NOT_FOUND`) if the target id doesn't resolve to an existing account. `409` (`code: USER_ALREADY_DEACTIVATED`) if the account is already deactivated — a conflict with the resource's current state, not a malformed request. `401` (`code: INVALID_CREDENTIALS`) for `admin`-on-`admin` with a missing or wrong `current_password`. `429` (`code: RATE_LIMIT_EXCEEDED`) past 10 requests per minute per caller IP, sharing account-creation's own counter. Returns `200` with the account's id/first name/last name/email/role/`is_active`.
- `PUT /api/v1/users/{user_id}/reactivate` — same permission/self-action/step-up rule and status codes as deactivate, except `409` (`code: USER_ALREADY_ACTIVE`) if the account is already active. Exists so a mistaken deactivation always has a recovery path. Returns `200` with the same shape as deactivate.
- A deactivated médico is excluded from `GET /api/v1/specialties/{specialty_id}/medics` and rejected (`404`, `code: MEDIC_NOT_FOUND`) by `GET /api/v1/medics/{medic_id}/available-slots` and `POST /api/v1/appointments` — a deactivated médico is never bookable. Not applied to `PUT /api/v1/appointments/{id}/cancel` or `.../reschedule`, which act on an appointment that already exists — reception must still be able to cancel/reschedule a patient's appointment with a médico who has since left.
- **Closed**: a JWT already issued to an account before it's deactivated used to stay valid until it expired (up to `Jwt:ExpiryMinutes`), since there's no token-revocation/denylist mechanism. This specific gap is now closed by the live, per-request account-status gate described in "Forced password change" below, which also enforces deactivation on every authenticated request (not just login) by checking `is_active` fresh from the database each time — a request made with a token belonging to a since-deactivated account is now rejected with `403` (`code: ACCOUNT_DEACTIVATED`) immediately, not just at its next login attempt. There's still no *general* token-revocation/denylist story for an otherwise-still-active account's leaked token (that stays valid until natural expiry) — only deactivation and a pending password change are enforced live.

### Resetting a forgotten/locked password

Enforced by `ClinixCore.Application.Users.PasswordResetService`, reusing the exact same role hierarchy as account creation/deactivation (`ClinixCore.Domain.Users.UserRoleHierarchy`), without creation's own one-time/mode gates — the same reasoning as deactivation/reactivation above. Self-reset is never allowed, for the same "nobody locks out only themselves" reason as self-deactivation.

| Acting role | May reset the password of |
| --- | --- |
| `sys_admin` | Any `admin` or `medic` account. |
| `admin` | Any `admin`, `medic`, `reception`, or `display` account. |
| `medic` | Any `special` account. |
| `reception`, `display`, `special` | *(none)* |

- `PUT /api/v1/users/{user_id}/reset-password` — body optional: `{"current_password": "..."}`, required only for `admin`-on-`admin` — same step-up re-authentication rule as "Deactivating/reactivating accounts" above, since resetting another `admin`'s password is just as sensitive as deactivating it. Same permission/self-action status codes as deactivate (`403`/`code: USER_PASSWORD_RESET_NOT_ALLOWED`, `404`/`code: USER_NOT_FOUND`, `401`/`code: INVALID_CREDENTIALS` for a missing/wrong `current_password`, `429`/`code: RATE_LIMIT_EXCEEDED` sharing account-creation's own counter). Sets the account's password to the **fixed, literal value `a.123456`** and flags the account as requiring a real password change before it can do anything else (see "Forced password change" below). Returns `200` with the account's id/first name/last name/email/role and the reset timestamp — **never the password itself**, since the caller already knows it's always this exact fixed value.
- **The fixed password is intentional, not a bug**: fixed and predictable by design, for operational simplicity — whoever resets the password doesn't need a secure side-channel to hand a freshly generated one to the affected person, they just tell them "your password is `a.123456`, you'll be asked to change it." This is a project-owner-accepted tradeoff for this project's current scope (trusted internal staff only) and should be revisited (e.g. a random one-time password with a secure delivery mechanism) before this system is ever exposed beyond that.
- **This endpoint doubles as "unlock"** — there's no separate unlock operation. Calling it again on an account that's already pending a password change simply re-runs the same reset (refreshes the timestamp, re-applies the same fixed password, the flag stays set) — this is the intended recovery path if, for instance, the 3-minute login window below already lapsed before the person got a chance to log in. It's never rejected as a conflict for being "already pending".

### Forced password change

A password reset doesn't just change the password — it forces a real change before the account can do anything else with it, enforced two different ways depending on whether a fresh login or an already-issued token is involved:

- **At login** (`ClinixCore.Application.Auth.AuthenticationService`): while an account's password change is pending, logging in with the fixed `a.123456` password only succeeds within **3 minutes** of the reset (`now - password_reset_at <= 3 minutes`). The real password hash is always checked regardless (so the account's previous real password, if somehow still known, correctly still fails) — only a correct, still-within-window temporary password succeeds. Once the window elapses, `a.123456` is rejected with the exact same `401`/`INVALID_CREDENTIALS` response as any other wrong password — this is a deliberate non-enumeration property: a caller can never distinguish "the window expired" from "that just isn't the password", in shape or in timing (the window check is a single in-memory comparison evaluated only after the real BCrypt comparison already ran, so it adds no new timing signal to the far more common wrong-password case, and negligible cost to the one case it does run on).
- **On every other authenticated request** (`ClinixCore.Api.Authorization.AccountStatusAuthorizationFilter`, backed by `ClinixCore.Application.Auth.IRequestAccountStatusGuard`): a successful login while a change is pending still issues a completely normal access token — `must_change_password` is deliberately never a JWT claim, since a stale claim in an already-issued token could wrongly keep blocking a user who already changed their password, or wrongly keep enforcing a block past the point it should be lifted, with no way to fix an already-issued token. Instead, a global MVC authorization filter runs on every authenticated action and looks up the acting user's `must_change_password`/`is_active` fresh from the database on every single request. If `must_change_password` is still `true`, every action except the dedicated change-password endpoint below is rejected with `403` (`code: PASSWORD_CHANGE_REQUIRED`). The same filter also enforces `is_active` on every request (see "Closed" note above) — rejecting with `403` (`code: ACCOUNT_DEACTIVATED`) regardless of whether a change is pending. `AllowAnonymous` actions (login, health) are skipped by this filter entirely, the same way ASP.NET Core's own authorization middleware already skips them for its `FallbackPolicy`.
- `POST /api/v1/auth/change-password` — body `{"current_password": "...", "new_password": "..."}`. The one action exempt from the `PASSWORD_CHANGE_REQUIRED` gate above, since it's the only way out of that state; still requires a valid, non-deactivated JWT like any other endpoint. Validates `current_password` against the stored hash (an identical check whether that hash is the fixed temporary one or a real one — this isn't reset-specific logic) and rejects with `401` (`code: INVALID_CREDENTIALS`) if it doesn't match. `400` (`code: VALIDATION_FAILED`) if `new_password` is under 8 or over 72 characters (the exact same bounds as account creation), or if it equals `current_password` (prevents "changing" to the same, possibly still-temporary, value and silently staying stuck). On success: persists the new password hash, clears `must_change_password`, clears `password_reset_at`, and returns `204` with no body. `429` (`code: RATE_LIMIT_EXCEEDED`) past 10 requests per minute per caller IP, sharing `POST /api/v1/auth/login`'s own counter — it checks a submitted password against a stored hash the same way login does, so an already-issued token of any role must not become an unlimited password-guessing oracle against its own account.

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

### Médico consulting room number

A plain, optional integer `admin` (or the lone médico, self-assigned, in independent mode) may attach to a médico's own account, enforced by `ClinixCore.Application.Medics.MedicConsultingRoomNumberService` reusing `ClinixCore.Domain.Medics.IMedicAccessGuard`'s exact configure rule — the same clinic/independent mode split as médico schedule/specialty configuration above. **Deliberately decoupled from the "Corridors and consulting rooms" catalog below**: this number is just a tag on the médico's own record, not a reference into that catalog — `docs/PROJECT.md` §5 describes admin's assignment and `display`'s corridor/consulting-room registration as two independent processes, and this project follows that split literally rather than merging them into one model.

- `PUT /api/v1/medics/{medic_id}/consulting-room-number` — body `{"consulting_room_number": <int> | null}`, `null` clears the assignment. Same `403`/`404` codes as médico schedule/specialty configuration above (`MEDIC_CONFIGURATION_NOT_ALLOWED`/`MEDIC_NOT_FOUND`). `400` (`code: VALIDATION_FAILED`) if `consulting_room_number` is present but not a positive integer. Returns `200` with `{"medic_id": "...", "consulting_room_number": ... | null}`.

A médico is only eligible for the `display`-performed pasillo assignment below once this number is non-null — see "Médico↔pasillo (corridor) assignment".

### Corridors and consulting rooms

The `display`-managed waiting-room signage catalog (`docs/PROJECT.md` §5): corridors ("pasillos") and the consulting rooms ("consultorios") registered within each. `display` is the only role that may ever call any action on either resource — a flat rule, not institution-mode-derived like Specialties/médico configuration — enforced by `ClinixCore.Application.Corridors.CorridorService`/`ConsultingRoomService`.

- `POST /api/v1/corridors` — body `{"name": "..."}`. `400` (`code: VALIDATION_FAILED`) for an empty or over-100-character name. Returns `201` with the created corridor's id/name.
- `GET /api/v1/corridors` — paginated list, ordered by name. Query params `page`/`page_size` as every other paginated endpoint.
- `POST /api/v1/corridors/{corridor_id}/consulting-rooms` — body `{"number": <int>}`. `404` (`code: CORRIDOR_NOT_FOUND`) if `corridor_id` doesn't exist. `400` (`code: VALIDATION_FAILED`) if `number` isn't a positive integer. **`number` is unique across the whole institution, not just within its own corridor** — two corridors can never contain a room with the same physical number, since a physical room number is meant to identify one specific room institution-wide. A duplicate returns `409` (`code: CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED`), backed by an institution-wide unique index at the database level. Returns `201` with the created consulting room's id/corridor id/number.
- `GET /api/v1/corridors/{corridor_id}/consulting-rooms` — paginated list of a corridor's consulting rooms, ordered by number. Query params `page`/`page_size` as every other paginated endpoint. Not scoped by whether `corridor_id` actually exists — a nonexistent one simply returns an empty page, the same lightweight precedent `GET /api/v1/specialties/{specialty_id}/medics` already set for a pure read.

### Médico↔pasillo (corridor) assignment

`display`-only, per `docs/PROJECT.md` §5 ("Es el único rol que puede realizar esta asignación médico↔pasillo"), enforced by `ClinixCore.Application.MedicCorridorAssignments.MedicCorridorAssignmentService`. A médico is eligible **only** once admin (or the médico themselves, in independent mode) has assigned them a non-null consulting room number via `PUT /api/v1/medics/{medic_id}/consulting-room-number` above — a médico without an assigned consulting room is not eligible.

**A médico works out of exactly one corridor at a time**: assigning a médico who's already assigned elsewhere silently replaces that prior assignment — there's no separate unassign step, the same full-replace precedent médico schedule/specialty configuration already set for a "this médico's one current X" resource, just applied to a single row instead of a collection.

- `POST /api/v1/corridors/{corridor_id}/medic-assignments` — body `{"medic_id": "..."}`. `404` (`code: CORRIDOR_NOT_FOUND`) if `corridor_id` doesn't exist. `404` (`code: MEDIC_NOT_FOUND`) if `medic_id` doesn't resolve to an existing account with role `medic`. `400` (`code: MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT`) if that médico's consulting room number is still null — treated the same as `PatientAccessGranteeNotEligibleException`'s own `400` precedent (a structurally valid id that simply fails a business eligibility rule), not a `409`, since nothing about the request itself conflicts with another request racing it. Returns `201` with the assignment, including the médico's own name so a `display` caller never needs a second lookup just to show who's assigned.
- `GET /api/v1/corridors/{corridor_id}/medic-assignments` — paginated list of médicos currently assigned to the corridor, most recently assigned first. Each item shaped like the assignment response above.

### Patients

Basic patient identification only - full name, identity document id (DNI/cédula/pasaporte - free text, no country-specific format validated), date of birth, and an optional contact phone. This is **not** the full historia clínica (diagnoses, prescriptions, allergies, antecedentes, adjuntos de estudios) - that's a separate, later feature; registering one here is simply the prerequisite every turno attaches to (`docs/PROJECT.md` §4).

Who may create/list patients is a flat, role-based rule, not institution-mode-derived like Specialties/médico configuration: `reception` registers patients in the clinic case (`docs/PROJECT.md` §2 grants it explicitly); `medic`/`special` do it in the independent case, since no `reception` account can ever exist there (it can only ever be created by an `admin`, which never exists in independent mode) yet turnos still require a patient to already exist. `admin`, `sys_admin`, and `display` can never create or list patients - kept consistent with `admin`/`sys_admin` never accessing patient data at all, even though a bare name/document id/date of birth/phone isn't clinical data per se.

- `POST /api/v1/patients` - body `{"full_name": "...", "document_id": "...", "date_of_birth": "YYYY-MM-DD", "phone": "..."}`. Requires a valid JWT with role `reception`, `medic`, or `special`. `document_id` is required; `phone` is optional; `date_of_birth` is required and must not be in the future. Returns `201` with the registered patient's id/full name/document id/date of birth/phone. `400` (`code: VALIDATION_FAILED`) for a malformed request (empty or over-200-character full name, empty or over-50-character document id, missing or future date of birth, or a phone that doesn't pass a loose sanity format check - digits with an optional leading `+` and optional spaces/hyphens/parentheses, 7-20 characters total; not a full international phone-format validator). Two patients may share the same full name - there's no uniqueness constraint on it. **`document_id` is deduplicated case-insensitively** (the same identifying document transcribed with different casing by different reception staff must still collide) — a duplicate returns `409` (`code: PATIENT_DOCUMENT_ID_ALREADY_REGISTERED`), backed by a case-insensitive unique index at the database level. The stored `document_id` keeps the casing it was entered with; only the comparison used for deduplication is lowercased.
- `GET /api/v1/patients` - paginated list, same roles as creation. Query params `page` (1-based, default `1`) and `page_size` (default `20`, max `100`, clamped rather than rejected if out of range). Returns `200` with `{"items": [...], "page": 1, "page_size": 20, "total_count": ..., "total_pages": ...}`, each item shaped like the registration response above, most recently registered patient first.

### Turnos (appointments)

Slot calculation (`ClinixCore.Domain.Appointments.AppointmentSlotCalculator`): for one médico/specialty/date, every schedule block that falls on that date's day of week is sliced into consecutive, duration-sized start times from the block's own start time — a partial leftover at a block's end that doesn't fit a full duration is never offered — then any slot overlapping an already-booked, non-cancelled appointment is excluded. `start_time`/`end_time` are snapshotted onto the appointment at booking time, so a later change to the médico's configured duration never silently shifts an already-booked appointment.

Who may create/cancel/reschedule a turno is the same clinic/independent mode derivation used for specialties and médico configuration, enforced by `ClinixCore.Domain.Appointments.AppointmentAccessGuard`:

| Institution mode | May create/cancel/reschedule |
| --- | --- |
| Clinic (an admin account exists) | `reception` only. |
| Independent (no admin account exists) | `medic` or `special` — always against the one médico that mode allows; no separate médico-identity check is needed beyond the role/mode check itself, since at most one médico account can exist in that mode. |

The spec states "only reception" for cancel/reschedule with no independent-mode caveat; extending the same mode-derived rule to cancel/reschedule (not just creation), for consistency with every other feature's permission model, is this feature's own explicit assumption.

Viewing available slots/médicos-by-specialty needs no mode check — any of `reception`, `medic`, `special` may read them. Viewing booked appointments (`GET /api/v1/appointments`) is scoped by role rather than mode: `reception` may filter by any médico (or none, meaning every médico); `medic` is always scoped to their own id, regardless of what `medic_id` was requested; `special` is always scoped to the médico who created their own account (resolved via that account's own `created_by` — no separate field).

- `GET /api/v1/specialties/{specialty_id}/medics` — médicos that have the given specialty enabled, paginated, each shaped `{"medic_id": "...", "first_name": "...", "last_name": "..."}`. Excludes any deactivated médico (see "Deactivating/reactivating accounts" above). Roles `reception`, `medic`, `special`.
- `GET /api/v1/medics/{medic_id}/available-slots?specialty_id={id}&date={yyyy-MM-dd}` — that médico's available start times for the given specialty/date, paginated, each item an `HH:mm:ss` time. `404` (`code: MEDIC_NOT_FOUND`) if `medic_id` doesn't resolve to an existing, active médico account. `404` (`code: MEDIC_SPECIALTY_NOT_ENABLED`) if the médico doesn't have that specialty enabled. `400` (`code: VALIDATION_FAILED`) for a past or malformed `date`. Roles `reception`, `medic`, `special`.
- `POST /api/v1/appointments` — body `{"patient_id": "...", "medic_id": "...", "specialty_id": "...", "date": "yyyy-MM-dd", "start_time": "HH:mm:ss"}`. `404` (`code: PATIENT_NOT_FOUND`) if the patient doesn't exist; `404` (`code: MEDIC_NOT_FOUND`) if `medic_id` doesn't resolve to an existing, active médico account; `404` (`code: MEDIC_SPECIALTY_NOT_ENABLED`) if the médico doesn't have the specialty enabled; `400` (`code: INVALID_APPOINTMENT_SLOT`) if `start_time` doesn't align with the médico's calculated schedule/duration grid for that date at all (an off-grid time); `409` (`code: APPOINTMENT_SLOT_UNAVAILABLE`) if it's grid-valid but another active appointment already occupies it (including the database-level race-defense path — a `UNIQUE` index on `(medic_id, date, start_time)`, scoped to non-cancelled rows only, so a cancelled appointment's slot can be rebooked). `403` (`code: APPOINTMENT_ACTION_NOT_ALLOWED`) per the mode-derived rule above. `400` (`code: VALIDATION_FAILED`) for a past or missing `date`/`start_time`. Returns `201` with the booked appointment.
- `GET /api/v1/appointments` — filters `medic_id`, `from`, `to` (all optional, dates `yyyy-MM-dd`), paginated, most recently created first, role-scoped visibility per the rule above. Each item shaped `{"appointment_id": "...", "patient_id": "...", "medic_id": "...", "specialty_id": "...", "date": "...", "start_time": "...", "end_time": "...", "status": "scheduled"}`.
- `PUT /api/v1/appointments/{id}/cancel` — `404` (`code: APPOINTMENT_NOT_FOUND`) if the appointment doesn't exist; `409` (`code: APPOINTMENT_ALREADY_CANCELLED`) if it's already cancelled — treated as a conflict with the resource's current state, not a malformed request. `403` (`code: APPOINTMENT_ACTION_NOT_ALLOWED`) per the mode-derived rule above. Returns `200` with the now-cancelled appointment.
- `PUT /api/v1/appointments/{id}/reschedule` — body `{"date": "yyyy-MM-dd", "start_time": "HH:mm:ss"}`, same slot validation as booking (the appointment's own current slot is excluded from the overlap check, so rescheduling back onto the same slot is allowed). Same status codes as cancel, plus `400`/`409` from the slot validation above. Returns `200` with the rescheduled appointment.

### Waiting-room queue (sala de espera, `docs/PROJECT.md` §5)

The last slice toward §5: `AppointmentStatus` gains `InProgress`/`Completed` alongside `Scheduled`/`Cancelled`. A médico calls their own next waiting patient in (`Scheduled` → `InProgress`) and later marks the consultation finished (`InProgress` → `Completed`) — the médico decides *when* to call the next one, never *which* patient; queue order strictly follows each appointment's own `start_time` (the assigned turno order), never arrival order or a manual pick. A médico has at most one `InProgress` appointment at a time, enforced both at the application level (checked before starting a new one) and, defense-in-depth, by a partial `UNIQUE` index on `(medic_id)` scoped to `status = 'InProgress'` — the same precedent the slot-availability index already set for a concurrent-request race. That slot-availability index itself now covers every non-cancelled status (not just `Scheduled`), so a slot a médico has already started or finished attending still can't be double-booked.

- `POST /api/v1/medics/{medic_id}/queue/call-next` — médico-only (`[Authorize(Roles = "Medic")]`), and the acting médico must equal `medic_id` — a médico may only call for their own queue, enforced by `ClinixCore.Application.Appointments.AppointmentService`. `403` (`code: QUEUE_ACTION_NOT_ALLOWED`) otherwise. `409` (`code: MEDIC_ALREADY_ATTENDING`) if this médico already has an `InProgress` appointment — it must be completed first. `404` (`code: NO_APPOINTMENT_WAITING`) if there's no remaining `Scheduled` appointment for today. Returns `200` with the now-`InProgress` appointment.
- `POST /api/v1/appointments/{id}/complete` — médico-only, and the acting médico must be the médico on the appointment (`403` `code: QUEUE_ACTION_NOT_ALLOWED` otherwise). `404` (`code: APPOINTMENT_NOT_FOUND`) if the appointment doesn't exist. `409` (`code: APPOINTMENT_NOT_IN_PROGRESS`) if it isn't currently `InProgress`. Returns `200` with the now-`Completed` appointment.
- `GET /api/v1/corridors/{corridor_id}/queue` — a corridor's current waiting-room state: every médico assigned to it (see "Médico↔pasillo (corridor) assignment" above), each with their own consulting room number, who they're currently attending (if anyone, with that patient's id/name), and their remaining waiting queue in strict turno order (each entry's patient id/name/`start_time`). **Role gate**: `display`, `medic`, `special`, and `reception` — this is operational routing data (patient name, consulting room, médico), exactly what a corridor's physical screen already shows a waiting room full of patients, so it isn't restricted by historia-clínica-style patient-identity rules the way §3's clinical data is. `sys_admin`/`admin` are still excluded, consistent with this project's standing rule that neither ever accesses patient-identifying information. `404` (`code: CORRIDOR_NOT_FOUND`) if the corridor doesn't exist.

**Real-time push**: a SignalR hub at `/hubs/corridor-queue` (`ClinixCore.Api.Hubs.CorridorQueueHub`, same role gate as the `GET` above, backed by a Redis backplane via `Microsoft.AspNetCore.SignalR.StackExchangeRedis` reusing this project's existing `Redis` connection string — no second Redis configuration). A connected client calls the hub method `JoinCorridorGroup(corridor_id)` to join that corridor's group, then receives a `ReceiveQueueUpdate` push whenever a médico assigned to that corridor calls a patient in or completes a consultation — payload `{"event_type": "patient_called" | "appointment_completed", "appointment_id": "...", "medic_id": "...", "medic_full_name": "...", "patient_id": "...", "patient_full_name": "...", "consulting_room_number": N}`, everything a waiting-room screen needs for its own text-to-speech announcement (out of scope for this backend — Web Speech API is a frontend concern), nothing more. A médico not currently assigned to a corridor (or missing a consulting room number) simply isn't broadcast to — not an error. Since browsers can't set the `Authorization` header on the WebSocket/Server-Sent-Events transports SignalR falls back to, the hub's own JWT bearer handler additionally accepts the token as an `access_token` query-string parameter, but only for requests to `/hubs/corridor-queue` specifically, never for a plain REST call.

Every `queue.patient_called`/`queue.appointment_completed` audit event (`ActorId`/`ActorRole`/`TargetId` = the appointment's own id/`TargetType`) deliberately never carries a patient or médico name — same discipline as every other clinical/operational audit event in this project. The SignalR broadcast payload above is a different thing from the audit log and *does* include names, since announcing them is its entire purpose.

### Patient access grants (historia clínica, access control)

The first slice toward `docs/PROJECT.md` §3 (historia clínica): the access-control foundation every later clinical-data feature (diagnósticos, recetas, alergias, adjuntos) builds on. `sys_admin`, `admin`, `reception`, and `display` can never access this data, regardless of institution mode or any grant — enforced by `ClinixCore.Application.PatientAccess.PatientAccessService.HasAccessAsync`, the single gate every future clinical-data endpoint must call:

| Institution mode | `medic` | `special` |
| --- | --- | --- |
| Independent (no admin account exists) | Always — their own practice. | Only through the médico who created their own account (resolved via that account's own `created_by`, the same field turnos' own `special` visibility already resolves through — no separate field). |
| Clinic (an admin account exists) | Only through an explicit, non-revoked grant for that exact (patient, medic) pair — no automatic case, not even for the médico who registered the patient. | Only through an explicit, non-revoked grant for that exact (patient, special) pair — identical rule to `medic` in clinic mode. |

Clinic-mode grants are admin-only, enforced by `ClinixCore.Application.PatientAccess.PatientAccessGrantService`:

- `POST /api/v1/patients/{patient_id}/access-grants` — body `{"grantee_user_id": "..."}`. `[Authorize(Roles = "Admin")]` only. `403` (`code: PATIENT_ACCESS_GRANT_NOT_ALLOWED`) if attempted in independent mode — access there is automatic and isn't grantable through this mechanism; treated the same as every other "this action isn't allowed under the current institution mode" case in this project (`SPECIALTY_CREATION_NOT_ALLOWED`, `MEDIC_CONFIGURATION_NOT_ALLOWED`, `APPOINTMENT_ACTION_NOT_ALLOWED`), not a `409`, since the request itself is well-formed — it's the current mode that makes it inapplicable. `404` (`code: PATIENT_NOT_FOUND`) if `patient_id` doesn't exist. `400` (`code: PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE`) if `grantee_user_id` doesn't resolve to an existing `medic` or `special` account — a nonexistent id and an existing account of any other role are rejected identically. **Idempotent**: granting access that's already granted is a no-op that returns the existing grant as-is (its original `granted_by`/`granted_at`, not a refreshed one), both at the pre-check level and, defense-in-depth, at the database level via a unique `(patient_id, grantee_user_id)` constraint that `PatientAccessGrantRepository` treats as a silent no-op rather than an error if a concurrent request wins the race. Returns `201` with the grant.
- `DELETE /api/v1/patients/{patient_id}/access-grants/{grantee_user_id}` — same `Admin`-only, same independent-mode `403`, same `404` if the patient doesn't exist. **Idempotent**: revoking access that isn't currently granted is a no-op, not an error. Returns `204` with no body.
- `GET /api/v1/patients/{patient_id}/access-grants` — paginated list of a patient's current grants, `Admin`-only, each shaped `{"patient_id": "...", "grantee_user_id": "...", "granted_by": "...", "granted_at": "..."}`. No independent-mode restriction (a plain read never conflicts with the automatic-access case the way a write would) and no finer-grained rule — nobody but `admin` has a legitimate reason to enumerate who has access, not even the médico asking "do I have access", which is a different, future-scoped mechanism if ever needed. `404` (`code: PATIENT_NOT_FOUND`) if the patient doesn't exist.

### Consultation notes (historia clínica, diagnósticos y notas de consulta)

The first real content slice of `docs/PROJECT.md` §3 (historia clínica): free-text diagnoses/consultation notes recorded against a patient over time, across different consultations. Every read and write goes through the same `ClinixCore.Domain.PatientAccess.IPatientAccessGuard` the access-grant foundation already established — the spec's access rule doesn't distinguish read from write, so `ClinixCore.Application.ConsultationNotes.ConsultationNoteService` doesn't either.

**Append-only**: there is no update/delete endpoint in this slice, and none is planned for it — a real clinical record stays immutable for legal/audit integrity, so a correction is a new note, not an edit of history.

- `POST /api/v1/patients/{patient_id}/consultation-notes` — body `{"content": "...", "appointment_id": "..."}` (`appointment_id` optional — a note isn't required to trace back to a pre-booked turno; a retroactive note, or one written outside the formal slot system, is equally valid). `[Authorize(Roles = "Medic,Special")]` at the controller level — the coarse narrowing to roles `IPatientAccessGuard` could ever grant access to; the real, per-patient, mode-aware decision happens inside the service. `403` (`code: PATIENT_ACCESS_DENIED`) if the guard denies access for this exact patient — checked *before* resolving the patient, the same precedent médico configuration's own `MedicAccessGuard` already settled, so an unauthorized caller can't distinguish "denied" from "patient doesn't exist" by response. `404` (`code: PATIENT_NOT_FOUND`) if `patient_id` doesn't exist. `400` (`code: INVALID_CONSULTATION_NOTE_APPOINTMENT`) if `appointment_id` is provided but doesn't resolve to an existing appointment, or resolves to one belonging to a different patient. `400` (`code: VALIDATION_FAILED`) for empty/whitespace-only or over-10000-character `content` (generous headroom — a full consultation narrative can legitimately run long). Returns `201` with the created note.
- `GET /api/v1/patients/{patient_id}/consultation-notes` — paginated list of a patient's notes, same access rule and roles as creation, most recently created first. Each item shaped `{"consultation_note_id": "...", "patient_id": "...", "appointment_id": "..." | null, "author_id": "...", "content": "...", "created_at": "..."}`. `403`/`404` as above.

Every `consultation_note.created` audit event (`ActorId`/`ActorRole`/`TargetId` = the new note's own id/`TargetType`) deliberately never carries `content` — `AuditEvent`'s own fixed shape (`Guid`/`Role`/short string identifiers only) makes attaching free-text clinical data to it structurally impossible, not just a convention this call site happens to follow.

### Prescriptions (historia clínica, recetas/prescripciones médicas)

The next content slice of `docs/PROJECT.md` §3 (historia clínica): medication prescriptions recorded against a patient over time, across different consultations. Each `Prescription` record represents exactly one medication — a visit where several drugs are prescribed produces several records, never one record bundling them. Same access pattern as consultation notes: every read and write goes through the same `ClinixCore.Domain.PatientAccess.IPatientAccessGuard`, so `ClinixCore.Application.Prescriptions.PrescriptionService` doesn't distinguish read from write either.

**Append-only**, for the same reason as consultation notes: no update/delete endpoint, none planned — a correction is a new prescription, not an edit of history.

- `POST /api/v1/patients/{patient_id}/prescriptions` — body `{"medication": "...", "dosage": "...", "duration_description": "...", "appointment_id": "..."}` (`appointment_id` optional, same reasoning as consultation notes — a prescription isn't required to trace back to a pre-booked turno). `[Authorize(Roles = "Medic,Special")]` at the controller level, same coarse narrowing as consultation notes. `403` (`code: PATIENT_ACCESS_DENIED`) if the guard denies access for this exact patient, checked before resolving the patient. `404` (`code: PATIENT_NOT_FOUND`) if `patient_id` doesn't exist. `400` (`code: INVALID_PRESCRIPTION_APPOINTMENT`) if `appointment_id` is provided but doesn't resolve to an existing appointment, or resolves to one belonging to a different patient. `400` (`code: VALIDATION_FAILED`) for an empty/whitespace-only or over-200-character `medication`/`dosage`/`duration_description` — unlike a consultation note's free-text narrative, these are short structured-ish fields (a drug name, a dosage instruction, a duration phrase), so 200 characters is generous headroom without the note's 10,000-character allowance. Returns `201` with the created prescription.
- `GET /api/v1/patients/{patient_id}/prescriptions` — paginated list of a patient's prescriptions, same access rule and roles as creation, most recently created first. Each item shaped `{"prescription_id": "...", "patient_id": "...", "appointment_id": "..." | null, "author_id": "...", "medication": "...", "dosage": "...", "duration_description": "...", "created_at": "..."}`. `403`/`404` as above.

Every `prescription.created` audit event (`ActorId`/`ActorRole`/`TargetId` = the new prescription's own id/`TargetType`) deliberately never carries `medication`/`dosage`/`duration_description` — the same sensitivity class as a consultation note's `content`, even though each field is shorter and more structured.

### Patient medical background (historia clínica, alergias y antecedentes relevantes)

The last content slice of `docs/PROJECT.md` §3 (historia clínica) before adjuntos: a patient's persistent allergy/history facts. Unlike consultation notes/prescriptions, an entry here is **never tied to a particular consultation/turno** — it's a standing fact about the patient themselves, not something recorded across consultations over time. Same access pattern as consultation notes/prescriptions: every read and write goes through the same `ClinixCore.Domain.PatientAccess.IPatientAccessGuard`, so `ClinixCore.Application.PatientMedicalBackground.PatientMedicalBackgroundService` doesn't distinguish read from write either.

**Not append-only, unlike consultation notes/prescriptions**: a wrong or resolved entry is deactivated, never hard-deleted or edited — the same precedent `ClinixCore.Domain.Users.User`'s own `Deactivate()` already settled, so the clinical audit trail always shows what was once on record.

- `POST /api/v1/patients/{patient_id}/medical-background` — body `{"type": "allergy" | "history", "description": "..."}`. `[Authorize(Roles = "Medic,Special")]` at the controller level, same coarse narrowing as consultation notes/prescriptions. `403` (`code: PATIENT_ACCESS_DENIED`) if the guard denies access for this exact patient, checked before resolving the patient. `404` (`code: PATIENT_NOT_FOUND`) if `patient_id` doesn't exist. `400` (`code: VALIDATION_FAILED`) for an unrecognized `type`, or an empty/whitespace-only or over-500-character `description` — longer than a prescription's 200-character structured fields since an allergy/history fact can reasonably need a bit more descriptive room, but far short of a consultation note's 10,000-character narrative, since this is a short, persistent fact rather than clinical prose. Returns `201` with the created entry, `is_active: true`.
- `GET /api/v1/patients/{patient_id}/medical-background` — paginated list of a patient's entries, same access rule and roles as creation, most recently created first. **Active entries only by default** — that's what's clinically relevant day-to-day — unless `include_inactive=true` is passed, which also includes deactivated entries. Each item shaped `{"entry_id": "...", "patient_id": "...", "type": "...", "description": "...", "author_id": "...", "created_at": "...", "is_active": true | false}`. `403`/`404` as above.
- `PUT /api/v1/patients/{patient_id}/medical-background/{entry_id}/deactivate` — same access rule and roles as creation. `404` (`code: PATIENT_MEDICAL_BACKGROUND_ENTRY_NOT_FOUND`) if `entry_id` doesn't exist, or resolves to one belonging to a different patient than `patient_id` — both cases are indistinguishable by response, the same non-enumeration precedent as consultation notes/prescriptions' own `appointment_id` cross-check. `409` (`code: PATIENT_MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED`) if the entry is already inactive — a conflict with the resource's current state, not a malformed request. Returns `200` with the now-inactive entry.

Every `patient_medical_background.added`/`patient_medical_background.deactivated` audit event (`ActorId`/`ActorRole`/`TargetId` = the entry's own id/`TargetType`) deliberately never carries `description` — the same sensitivity class as a consultation note's `content`/a prescription's `medication`/`dosage`/`duration_description`.

### Patient attachments (historia clínica, adjuntos de estudios médicos)

The last content slice of `docs/PROJECT.md` §3 (historia clínica): adjuntos de estudios médicos (análisis de laboratorio, imágenes, etc.). Unlike every other historia clínica feature so far, the actual file content never lives in Postgres - it's stored in AWS S3 (bucket `clinixcore-attachments-219733829325`, region `us-east-1`; see the root `CLAUDE.md`'s stack section), behind `ClinixCore.Domain.PatientAttachments.IAttachmentStorage`, implemented by `ClinixCore.Infrastructure.PatientAttachments.S3AttachmentStorage`. `ClinixCore.Application.PatientAttachments.PatientAttachmentService` only ever stores/reads this attachment's *metadata* (file name, content type, size, and the S3 object key) in Postgres; it uploads to storage only after `ClinixCore.Domain.PatientAccess.IPatientAccessGuard` and the patient's own existence are both confirmed. Same access pattern as every other clinical-data feature: every read and write goes through that same guard, so this service doesn't distinguish read from write either.

**Append-only**, for the same reason as consultation notes/prescriptions: no update/delete endpoint, none planned.

- `POST /api/v1/patients/{patient_id}/attachments` — `multipart/form-data`, a single form file field. `[Authorize(Roles = "Medic,Special")]` at the controller level, same coarse narrowing as the other clinical-data controllers. `403` (`code: PATIENT_ACCESS_DENIED`) if the guard denies access for this exact patient, checked before resolving the patient or touching storage. `404` (`code: PATIENT_NOT_FOUND`) if `patient_id` doesn't exist. `400` (`code: VALIDATION_FAILED`) if the file's content type isn't one of a closed allow-list (`image/jpeg`, `image/png`, `application/pdf` — the spec's own examples: lab results, imaging), or the file is empty or over **10 MB** (comfortably covers a scanned lab report or a phone photo of a study, well under Kestrel's default 30 MB request body limit, so no server-level limit needed raising for this feature). Returns `201` with the attachment's metadata — never the file's `storage_key`, which stays an internal detail. The uploaded file's name is never trusted as-is: `ClinixCore.Domain.PatientAttachments.PatientAttachmentFileNameSanitizer` strips any directory portion and replaces every character outside a small safe set with `_` before it's either stored as this attachment's own `file_name` or used to build its S3 object key (`patients/{patient_id}/{attachment_id}/{sanitized_file_name}`) — defeating path traversal and unsafe characters at the one place the name is ever sanitized, not re-sanitized again inside `S3AttachmentStorage` itself.
- `GET /api/v1/patients/{patient_id}/attachments` — paginated list of a patient's attachments, same access rule and roles as upload, most recently created first. Each item shaped `{"attachment_id": "...", "patient_id": "...", "author_id": "...", "file_name": "...", "content_type": "...", "file_size_bytes": ..., "created_at": "..."}`. `403`/`404` as above.
- `GET /api/v1/patients/{patient_id}/attachments/{attachment_id}/download-url` — same access rule and roles. Returns `200` with `{"download_url": "...", "expires_at": "..."}` — a time-limited AWS S3 presigned URL (standard pattern for secure, scalable file access; this API never streams the file itself), valid for **15 minutes** from when it's issued. Kept short since the URL itself, not a bearer token, is what authorizes the download for whoever holds it — the same short-presigned-URL practice AWS's own documentation recommends for sensitive content, trading convenience for a narrower exposure window if the URL ever leaks (browser history, a proxy log, a forwarded link). `404` (`code: PATIENT_ATTACHMENT_NOT_FOUND`) if `attachment_id` doesn't exist, or resolves to one belonging to a different patient than `patient_id` — both cases indistinguishable by response, the same non-enumeration precedent as every other feature's own cross-patient check.

Every `patient_attachment.uploaded` audit event (`ActorId`/`ActorRole`/`TargetId` = the attachment's own id/`TargetType`) deliberately never carries `file_name`, `content_type`, or `file_size_bytes`. `content_type`/`file_size_bytes` are purely technical and would arguably be safe to log on their own, but `file_name` specifically is treated as sensitive-by-association — a client-chosen file name can embed clinically sensitive information (e.g. a patient's own name or a diagnosis typed into the name by whoever uploaded it) — so all three get the same treatment uniformly, rather than logging some fields of the same event and not others. `AuditEvent`'s own fixed shape (`Guid`/`Role`/short string identifiers only) already makes attaching any of them structurally impossible either way.

AWS credentials are never configured by this project directly - `S3AttachmentStorage` relies entirely on the AWS SDK for .NET's own default credential provider chain (environment variables, shared credentials file, or an attached IAM role). Only the bucket name and region are this project's own configuration (see `AttachmentStorage:BucketName`/`AttachmentStorage:Region` below) - neither is a secret.

### Observability and logs (`sys_admin` panel, `docs/PROJECT.md` §6)

§6's business-action audit trail is a persisted Postgres feature, built on top of the `ClinixCore.Domain.Auditing.IAuditLogger` every business service already calls (login, user lifecycle, specialty/schedule/patient changes, appointment lifecycle, queue events, etc.). System metrics and application/error logs, by contrast, move through the Grafana/Prometheus/Loki stack described below, project-owner-confirmed - neither is persisted in this project's own Postgres schema anymore.

- **Persisted audit trail**: `ClinixCore.Infrastructure.Auditing.PersistingAuditLogger` is the `IAuditLogger` registered for DI - it fans out to both the console/file/Loki sinks below (`SerilogAuditLogger`) and a Postgres write into the `audit_events` table (`ClinixCore.Domain.Auditing.StoredAuditEvent`/`IAuditEventRepository`). The Postgres write is best-effort and detached from the caller: `LogAction` stays synchronous and never blocks on it, and a write failure there is only ever logged as a warning, never thrown - the business action it's recording has already succeeded by the time this runs. Never exposes clinical patient data - `AuditEvent`'s own fixed shape (`Guid`/`Role`/short string identifiers only) makes that structurally impossible.
- `GET /api/v1/audit-events` — `[Authorize(Roles = "SysAdmin,Admin")]`. `admin` gets exactly the same unrestricted access as `sys_admin` here - project-owner-confirmed, since `admin` already sees/manages other `admin` accounts, so the audit trail adds no data `admin` couldn't otherwise infer. No other role can ever call this endpoint. Paginated, most recently occurred first. Filterable by `action` (prefix match - e.g. `action=auth.` returns every auth-related event, not just an exact one), `actor_id`, and a `from`/`to` date range (both `DateTimeOffset`). Each item shaped `{"id": "...", "action": "...", "actor_id": "..." | null, "actor_role": "..." | null, "target_id": "..." | null, "target_type": "..." | null, "occurred_at": "..."}`.

**System metrics (Prometheus)**: `ClinixCore.Api.Observability.ObservabilityServiceCollectionExtensions.AddObservabilityMetrics` wires up the OpenTelemetry .NET SDK's metrics pipeline - ASP.NET Core's own built-in HTTP request metrics (`OpenTelemetry.Instrumentation.AspNetCore`), process CPU/memory/thread metrics (`OpenTelemetry.Instrumentation.Process`), and .NET runtime GC/thread-pool metrics (`OpenTelemetry.Instrumentation.Runtime`) - exported via `OpenTelemetry.Exporter.Prometheus.AspNetCore`.

- `GET /metrics` — Prometheus scrape target, mapped via `MapPrometheusScrapingEndpoint()`. Deliberately `AllowAnonymous()`: it's scraped directly by Prometheus, not a browser/authenticated client, which is the documented, standard posture for this endpoint. `DisableHttpMetrics()` is applied to both this endpoint and `/health`, so neither shows up as a data point in the very HTTP-request-duration metric this endpoint reports.
- Superseded entirely: the former `GET /api/v1/sys-admin/system-metrics` live snapshot (`System.Diagnostics.Process`/`GC`-based) and the former `GET /api/v1/sys-admin/technical-errors` persisted exception log have both been removed - replaced by the Prometheus/Loki stack described here.

**Application and error logs (Loki)**: Serilog now writes to three sinks - console (unchanged), a local rolling file (`Serilog.Sinks.File`, daily-rolling, 14 days retained, under the gitignored `logs/` directory), and Grafana Loki (`Serilog.Sinks.Grafana.Loki`, endpoint configured via `Observability:LokiUrl` below). `GlobalExceptionHandler` logs every unhandled exception via `ILogger` (reaching all three sinks) instead of persisting a separate `technical_errors` row - an unhandled exception is a log event now, not a database record. Two-stage Serilog initialization (`CreateBootstrapLogger()` then `AddSerilog((services, lc) => ...)`) is used so the final logger can read `Observability:LokiUrl` from configuration; the existing correlation-ID enrichment and the `Microsoft.AspNetCore.Hosting.Diagnostics` JWT-leak log-level override both still apply to all three sinks.

The actual Grafana/Prometheus/Loki stack itself lives in a separate compose file at `../observability/` (infrastructure this project depends on but doesn't own, unlike its own Postgres/Redis — see "Configuration" below) - see that directory's own `README.md` to bring it up.

## Configuration

`src/Api/appsettings.json` is committed with placeholder values only. `src/Api/appsettings.Development.json` holds the real values for this machine's local dev environment and is gitignored — create it yourself on a fresh checkout using the shape and values below. These values point at the same Postgres/Redis containers the root `docker-compose.yml` starts, reached on their host-published ports (see that file's own comments for why they're not Postgres/Redis's standard ports).

| Key | Purpose | Local dev value |
| --- | --- | --- |
| `ConnectionStrings:Postgres` | Npgsql connection string. The `Search Path` segment points EF Core/DbUp at this project's own schema, `clinixcore`, inside this project's own `postgres` database — see [docs/conventions/local-environment.md](../docs/conventions/local-environment.md). | `Host=localhost;Port=5433;Database=postgres;Username=admin;Password=admin;Search Path=clinixcore` |
| `ConnectionStrings:Redis` | `StackExchange.Redis` connection string for caching, the `/health` check, and the waiting-room queue's SignalR backplane (`Microsoft.AspNetCore.SignalR.StackExchangeRedis`) — one connection string, reused for all three, never a second Redis configuration. | `localhost:6380` |
| `Migrations:RunOnStartup` | Whether this process applies pending DbUp scripts (`Infrastructure`'s embedded `V{number}__{description}.sql` files) on startup. Enable on exactly one instance per environment. | `true` |
| `Jwt:SigningKey` | Symmetric key used to both sign and validate self-issued JWTs. Must be at least 32 bytes (256 bits) for HMAC-SHA256 — the app fails fast at startup otherwise. Generate your own rather than reusing another environment's. | *(generate your own, e.g. `openssl rand -base64 48`)* |
| `Jwt:Issuer` | `iss` claim value, validated on every request. | `clinix-core-server` |
| `Jwt:Audience` | `aud` claim value, validated on every request. | `clinix-core-clients` |
| `Jwt:ExpiryMinutes` | How long an issued access token stays valid. | `60` |
| `AttachmentStorage:BucketName` | S3 bucket patient attachments are uploaded to. Not a secret. | `clinixcore-attachments-219733829325` |
| `AttachmentStorage:Region` | AWS region the bucket lives in. Not a secret. | `us-east-1` |
| `Observability:LokiUrl` | Base URI of the Grafana Loki instance Serilog pushes logs to (see `../observability/`). Not a secret. | `http://localhost:3100` |
| `ForwardedHeaders:TrustedNetworks` | List of CIDR ranges (e.g. `172.28.0.0/16`) whose immediate peer is trusted to supply `X-Forwarded-For`/`X-Forwarded-Proto`/`X-Forwarded-Host` — see "Forwarded headers" below. Empty/absent disables forwarded-header processing entirely. Not a secret. | `[]` (single-instance `dotnet run` sits directly in front of its own client, no proxy to trust) |
| `ForwardedHeaders:ForwardLimit` | How many proxy hops of `X-Forwarded-*` are processed from the client end of the header. ASP.NET Core's own default if left unconfigured elsewhere is `1`; this project always sets it explicitly rather than relying on that default. | `1` |
| `Cors:AllowedOrigins` | List of exact browser origins (scheme + host + port) allowed to call this API cross-origin — see "CORS" below. Empty/absent disallows every origin. Not a secret. | `["http://localhost:5173"]` (`clinix-core-web`'s Vite dev server) |

### CORS

`ClinixCore.Api.Cors.CorsServiceCollectionExtensions.AddConfiguredCors` wires up ASP.NET Core's CORS middleware entirely from the `Cors:AllowedOrigins` configuration above — no origin is hardcoded in code, since a real deployment serves its frontend from whatever origin it's actually hosted on, and that can't be a single value baked into the app.

- **Never `AllowAnyOrigin()`** — an explicit origin allow-list is this project's standing CORS security posture, not a convenience shortcut for the dev frontend specifically.
- **Safe default when `AllowedOrigins` is empty or the whole section is absent**: `CorsPolicyBuilder.WithOrigins()` is called with no arguments, so no origin ever matches the policy — the same fail-closed default `ForwardedHeaders:TrustedNetworks` uses above.
- `AllowCredentials()` is deliberately never set — this API's auth is a bearer JWT returned in the login response body, never a cookie, so the browser never needs to send credentials cross-origin for this API to work.
- The single-instance `dotnet run` dev workflow picks this up from `appsettings.Development.json` (`http://localhost:5173`, Vite's default dev server port); the root `docker-compose.yml`'s own `backend` service sets the same value directly via `Cors__AllowedOrigins__0`, since `clinix-core-server/README.md`'s own "Running" section documents that compose as a supported way to develop the frontend against a live backend, not just a backend-only environment.

### Forwarded headers

`ClinixCore.Api.ForwardedHeaders.ForwardedHeadersServiceCollectionExtensions.AddConfiguredForwardedHeaders` wires up ASP.NET Core's Forwarded Headers Middleware entirely from the `ForwardedHeaders:TrustedNetworks`/`ForwardedHeaders:ForwardLimit` configuration above — no network is hardcoded in code, since a real deployment typically runs one instance per VM, each sitting behind its own reverse proxy/load balancer on its own network, and that network can't be a single value baked into the app.

- **Safe default when `TrustedNetworks` is empty or the whole section is absent**: forwarded-header processing is disabled outright (`ForwardedHeadersOptions.ForwardedHeaders = ForwardedHeaders.None`), rather than left with an empty `KnownIPNetworks`/`KnownProxies`. The middleware only runs its known-proxy check when at least one of those two collections is non-empty — leaving both empty skips the check entirely and would trust every caller's forwarded headers, not none. This is the single-instance `dotnet run` workflow's own configuration today (no entries), matching its existing direct-connection behavior exactly.
- **Each deployment instance sets `ForwardedHeaders:TrustedNetworks` to whatever network its own reverse proxy/load balancer actually sits on.** Via environment variables (ASP.NET Core's double-underscore syntax for nested keys/array indices), e.g. for an instance behind a proxy on `10.20.0.0/24`:

  ```bash
  ForwardedHeaders__TrustedNetworks__0=10.20.0.0/24
  ForwardedHeaders__ForwardLimit=1
  ```

  A topology with more than one proxy hop in front of an instance (e.g. a load balancer, then an nginx per VM) adds further entries (`ForwardedHeaders__TrustedNetworks__1=...`) and/or raises `ForwardedHeaders__ForwardLimit` to the actual number of hops to trust.
- The local distributed/HTTPS test harness (see "Local distributed/HTTPS test harness" above) sets `ForwardedHeaders__TrustedNetworks__0` to its own `172.28.0.0/16` network directly in its own `docker-compose.yml`, the same way it already sets `Jwt__SigningKey`/`Observability__LokiUrl`.

Example `appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5433;Database=postgres;Username=admin;Password=admin;Search Path=clinixcore",
    "Redis": "localhost:6380"
  },
  "Migrations": {
    "RunOnStartup": true
  },
  "Jwt": {
    "SigningKey": "<generate your own>",
    "Issuer": "clinix-core-server",
    "Audience": "clinix-core-clients",
    "ExpiryMinutes": 60
  },
  "AttachmentStorage": {
    "BucketName": "clinixcore-attachments-219733829325",
    "Region": "us-east-1"
  },
  "Observability": {
    "LokiUrl": "http://localhost:3100"
  },
  "ForwardedHeaders": {
    "TrustedNetworks": [],
    "ForwardLimit": 1
  },
  "Cors": {
    "AllowedOrigins": ["http://localhost:5173"]
  }
}
```
