# Load testing

Load-testing tooling for `clinix-core-server` - not application code, same category as
`observability/`: infrastructure this project depends on for its own development process, kept
out of the backend's own source tree.

Tool: [k6](https://k6.io) (Grafana Labs, MIT-licensed scripts/runner). Install via `winget install
--id GrafanaLabs.k6 -e` on Windows, or the platform-specific instructions at
[k6.io/docs/get-started/installation](https://k6.io/docs/get-started/installation/).

Targets the local distributed/HTTPS test harness (`distributed-harness/docker-compose.yml`) at
`https://localhost:8443` - nginx round-robins plain HTTP to 2 backend replicas, so load here also
exercises multi-replica behavior, not just a single process. Bring it up first (the repo root's
own `docker-compose.yml` must already be up, see `distributed-harness/README.md`):

```bash
cd distributed-harness
docker compose up -d
```

## Running against a remote target

Both the seeder and every k6 scenario default to the local harness above with no arguments at
all. To point the whole flow at a different target (another environment, another VM) instead,
without touching any script:

1. **Seed data against the remote target.** Pass its API base URL and the credentials of an
   `admin`/`reception`/`display` account that already exists there (these three roles are the
   ones the seeder actually acts as - `reception` to create patients, `display` to create the
   corridor/médico assignments, `admin` for everything else). `sys_admin`'s credentials are only
   written through to `seed-data.json` for the `general-reads.js` scenario to log in with later,
   not used by the seeder itself:

   ```bash
   python scripts/seed_data.py \
     --base-url https://remote-target.example.com/api/v1 \
     --admin-email admin@remote.example.com --admin-password '...' \
     --reception-email reception@remote.example.com --reception-password '...' \
     --display-email display@remote.example.com --display-password '...' \
     --sysadmin-email sysadmin@remote.example.com --sysadmin-password '...'
   ```

   The same values can be passed as environment variables instead (`LOADTEST_BASE_URL`,
   `LOADTEST_ADMIN_EMAIL`/`LOADTEST_ADMIN_PASSWORD`, and the `LOADTEST_RECEPTION_*`/
   `LOADTEST_DISPLAY_*`/`LOADTEST_SYSADMIN_*` equivalents) - useful for CI or anywhere passing
   secrets as CLI args isn't desirable. `--base-url`/`LOADTEST_BASE_URL` must include the
   `/api/v1` prefix, matching the value `seed-data.json` itself stores.

   If the remote target terminates TLS with a certificate not in this machine's trust store (the
   local harness's mkcert certificate is the only case that needs this today), add
   `--insecure-skip-tls-verify` (or `LOADTEST_INSECURE_SKIP_TLS_VERIFY=true`) - it's on by default
   only because the local harness needs it; a remote target with a real certificate should leave
   it off (`--no-insecure-skip-tls-verify` / `LOADTEST_INSECURE_SKIP_TLS_VERIFY=false`).

2. **Run a k6 scenario against the same target.** k6's own `-e` flag (or a plain shell
   environment variable, since this project's k6 keeps `--include-system-env-vars` at its
   default of `true`) overrides `BASE_URL`/`INSECURE_SKIP_TLS_VERIFY` the same way, falling back
   to whatever `seed-data.json` just got written with if omitted:

   ```bash
   cd k6
   k6 run -e BASE_URL=https://remote-target.example.com/api/v1 \
     -e INSECURE_SKIP_TLS_VERIFY=false \
     general-reads.js
   ```

   Every other target-independent knob (`VUS`, `DURATION`, `HOLD_SECONDS`) still works exactly as
   documented below.

## One-time setup

1. **Seed data.** `scripts/seed_data.py` (stdlib-only Python, no dependencies to install) creates
   the specialties/médicos/schedules/patients/corridor the scenarios below need, and writes
   `seed-data.json` (gitignored - regenerate it, never commit it; it holds plaintext dev-only test
   credentials). Safe to re-run - it skips anything that already exists:

   ```bash
   python scripts/seed_data.py
   ```

   This assumes the `admin1@clinixcore.local`/`loadtest-reception1@clinixcore.local`/
   `display1@clinixcore.local`/`sysadmin@clinixcore.local` accounts already have known-good
   passwords. If they don't (e.g. after a password reset you don't have the new value for), redo
   the recovery flow documented in `clinix-core-server/README.md`'s "Bootstrapping the first
   sys_admin" and "Resetting a forgotten/locked password" sections - restore `sys_admin`'s hash
   with its own `hash-password` CLI mode plus a direct SQL `UPDATE` (the same mechanism that
   section already documents for the initial `INSERT`), then use `sys_admin`/`admin` to reset and
   change the rest through the real API, never another raw SQL write.

2. **Prometheus remote-write receiver.** `observability/docker-compose.yml`'s `prometheus`
   service now runs with `--web.enable-remote-write-receiver` so k6 can push its own run metrics
   into the same Prometheus Grafana already reads from:

   ```bash
   cd observability
   docker compose up -d prometheus
   ```

## Running a scenario

```bash
cd load-testing/k6
k6 run --insecure-skip-tls-verify --out experimental-prometheus-rw appointment-booking.js
```

`--insecure-skip-tls-verify` is needed because the harness's mkcert certificate isn't in k6's own
trust store. `--out experimental-prometheus-rw` ships k6's metrics to Prometheus at its default
`http://localhost:9090/api/v1/write` (override with `K6_PROMETHEUS_RW_SERVER_URL` if Prometheus
isn't on localhost). Every run's series is labelled `testid` (a random value per run) in
Prometheus/Grafana, so separate runs don't blend together.

Override VUs/duration per run, e.g. a shorter smoke run before a full one:

```bash
VUS=10 DURATION=30s k6 run --insecure-skip-tls-verify appointment-booking.js
```

### Scenarios

- `appointment-booking.js` - reception listing a médico's available slots and booking one, the
  turno flow itself. Deliberately races many VUs for the same slot; a 409
  (`APPOINTMENT_SLOT_UNAVAILABLE`) is the correct outcome for every loser of that race, not a
  failure. After a run, confirm no real double-booking ever reached the database:

  ```sql
  select medic_id, date, start_time, count(*)
  from clinixcore.appointments
  where status <> 'Cancelled'
  group by medic_id, date, start_time
  having count(*) > 1;
  ```

  (Expected: zero rows - the slot-availability `UNIQUE` index is exactly what should prevent this
  at the database level even if application-level logic somehow raced.)

- `general-reads.js` - simple paginated listings (patients, specialties, audit-events), each
  called with a token for a role actually allowed to read it.

- `queue-websocket.js` - many concurrent WebSocket connections to the corridor-queue SignalR hub,
  each performing the real SignalR JSON Hub Protocol handshake (not raw WebSocket) and joining a
  corridor group, then holding the connection open for `HOLD_SECONDS` (default 30s).

## Why these two SignalR specifics

Before writing `queue-websocket.js`, both of the following were verified against this project's
own running hub, not assumed from memory:

- The JSON Hub Protocol handshake (`{"protocol":"json","version":1}` + `\x1e`, answered with `{}`
  + `\x1e`) - confirmed with a throwaway k6 script hitting the live harness.
- `negotiateVersion=1`'s response carries a separate `connectionToken` from `connectionId`, and
  the WebSocket URL must carry that token as `?id=<connectionToken>`, not `connectionId` - also
  confirmed the same way.

## Infrastructure fixes this task required

Two pre-existing gaps in the harness surfaced while building `queue-websocket.js`, both fixed in
`distributed-harness/nginx/nginx.conf`:

1. **No WebSocket upgrade support.** The nginx config had no `Upgrade`/`Connection` header
   forwarding at all, so a WebSocket handshake through the harness couldn't succeed - nginx would
   proxy it as a plain, non-upgraded HTTP request. Fixed with the standard nginx `map`-based
   `Connection: upgrade` forwarding, scoped to the hub's own `location`.
2. **No session affinity for the hub.** nginx's plain round-robin upstream sends each request to
   whichever backend is next in rotation - fine for stateless REST calls, but a SignalR
   connection's negotiate call and its subsequent WebSocket upgrade are two separate requests that
   must land on the *same* backend process (the negotiated connection id only exists in that
   process's memory; the Redis backplane fans broadcasts out between instances, it doesn't make a
   connection id resolvable from a different one). Without affinity, roughly half of all
   connection attempts would fail outright, independent of any real load. Fixed with a second,
   `ip_hash`-based upstream used only for the hub's `location`, leaving every other route on the
   original round-robin upstream.

Both are one-line-per-concept, standard nginx patterns, not a load-testing workaround - they were
simply never exercised before this task, since nothing had opened a WebSocket connection through
this harness until now.
