// Shared by every scenario script under load-testing/k6/ - loads the seed data
// scripts/seed_data.py already wrote, so each scenario doesn't duplicate its own copy of ids and
// credentials. open() only works from the init context, which is why this runs at module load
// time rather than inside setup()/default().
export const SEED = JSON.parse(open('../../seed-data.json'));

// k6's own environment-variable override mechanism (`k6 run -e BASE_URL=...`, or a plain shell
// env var since this project's k6 keeps --include-system-env-vars at its default of true) lets a
// scenario target a different environment without touching the script - falls back to the
// locally seeded value so the unchanged local flow needs no override at all. Must include the
// /api/v1 prefix, matching seed-data.json's own base_url shape.
export const BASE_URL = __ENV.BASE_URL || SEED.base_url;

// Same host as BASE_URL but without the /api/v1 REST prefix - the corridor-queue SignalR hub
// lives directly under the host root.
export const API_ORIGIN = BASE_URL.replace(/\/api\/v1\/?$/, '');

function parseBooleanEnvVar(value, defaultValue) {
  if (value === undefined) {
    return defaultValue;
  }
  return value.toLowerCase() === 'true';
}

// Mirrors BASE_URL's override mechanism - defaults to true (today's behavior) since the local
// harness's mkcert certificate isn't in k6's own trust store.
export const INSECURE_SKIP_TLS_VERIFY = parseBooleanEnvVar(__ENV.INSECURE_SKIP_TLS_VERIFY, true);

export const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function authHeaders(token) {
  return { Authorization: `Bearer ${token}`, ...JSON_HEADERS };
}
