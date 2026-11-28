// Realistic simple-read load: patients/specialties/audit-events listings, each called with a
// token for a role actually allowed to read it, against the distributed harness.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, SEED, authHeaders, INSECURE_SKIP_TLS_VERIFY } from './lib/config.js';

const READ_PAGE_SIZE = 20;

export const options = {
  scenarios: {
    reads: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 80),
      duration: __ENV.DURATION || '3m',
    },
  },
  insecureSkipTLSVerify: INSECURE_SKIP_TLS_VERIFY,
};

function login(credentials) {
  const res = http.post(`${BASE_URL}/auth/login`, JSON.stringify(credentials), {
    headers: { 'Content-Type': 'application/json' },
  });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${credentials.email}: ${res.status} ${res.body}`);
  }
  return res.json('access_token');
}

export function setup() {
  return {
    receptionToken: login(SEED.credentials.reception),
    medicToken: login(SEED.credentials.medic),
    adminToken: login(SEED.credentials.admin),
    sysAdminToken: login(SEED.credentials.sysadmin),
  };
}

function listPatients(data) {
  const res = http.get(`${BASE_URL}/patients?page_size=${READ_PAGE_SIZE}`, {
    headers: authHeaders(data.receptionToken),
    tags: { endpoint: 'list_patients' },
  });
  check(res, { 'list patients succeeded': (r) => r.status === 200 });
}

function listSpecialties(data) {
  const res = http.get(`${BASE_URL}/specialties?page_size=${READ_PAGE_SIZE}`, {
    headers: authHeaders(data.medicToken),
    tags: { endpoint: 'list_specialties' },
  });
  check(res, { 'list specialties succeeded': (r) => r.status === 200 });
}

function listAuditEvents(data) {
  // Alternates caller role (sys_admin/admin) so both of the only two roles ever allowed to read
  // this endpoint (RoleGroups.SysAdminAdmin) get real traffic, not just one of them.
  const token = Math.random() < 0.5 ? data.sysAdminToken : data.adminToken;
  const res = http.get(`${BASE_URL}/audit-events?page_size=${READ_PAGE_SIZE}`, {
    headers: authHeaders(token),
    tags: { endpoint: 'list_audit_events' },
  });
  check(res, { 'list audit-events succeeded': (r) => r.status === 200 });
}

const READ_ACTIONS = [listPatients, listSpecialties, listAuditEvents];

export default function (data) {
  const action = READ_ACTIONS[Math.floor(Math.random() * READ_ACTIONS.length)];
  action(data);
  sleep(Math.random() * 0.8 + 0.2);
}
