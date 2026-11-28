// Load test for the most critical business flow: reception listing a médico's calculated
// available slots and booking a turno against one of them. Run against the distributed harness
// (https://localhost:8443, nginx + 2 backend replicas) so booking contention is also exercised
// across instances, not just within one process.
//
// Real, expected outcome under load: several VUs racing for the same slot, where exactly one
// booking succeeds (201) and the rest are correctly rejected (409 APPOINTMENT_SLOT_UNAVAILABLE) -
// not a test failure. What *would* be a real bug is two non-cancelled appointments ending up
// persisted for the same (medic_id, date, start_time) - checked separately, directly against the
// database, after the run.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { BASE_URL, SEED, authHeaders, INSECURE_SKIP_TLS_VERIFY } from './lib/config.js';

const WEEKDAYS_TO_BOOK_AGAINST = 10;
const AVAILABLE_SLOTS_PAGE_SIZE = 50;

const bookingSucceeded = new Counter('appointment_booking_succeeded');
const bookingRejectedSlotTaken = new Counter('appointment_booking_rejected_slot_taken');
const bookingNoSlotsAvailable = new Counter('appointment_booking_no_slots_available');
const bookingUnexpectedError = new Counter('appointment_booking_unexpected_error');

export const options = {
  scenarios: {
    booking: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 60),
      duration: __ENV.DURATION || '3m',
    },
  },
  insecureSkipTLSVerify: INSECURE_SKIP_TLS_VERIFY,
};

// Every médico's schedule is a recurring Monday-Friday weekly block (see scripts/seed_data.py),
// so any future weekday is a valid day to query - computed fresh on every run rather than baked
// into seed-data.json, so the seed data never goes stale.
function nextWeekdays(count) {
  const dates = [];
  const cursor = new Date();
  while (dates.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const dayOfWeek = cursor.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
  }
  return dates;
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export function setup() {
  const loginRes = http.post(`${BASE_URL}/auth/login`, JSON.stringify(SEED.credentials.reception), {
    headers: { 'Content-Type': 'application/json' },
  });
  if (loginRes.status !== 200) {
    throw new Error(`Reception login failed: ${loginRes.status} ${loginRes.body}`);
  }

  return {
    receptionToken: loginRes.json('access_token'),
    dates: nextWeekdays(WEEKDAYS_TO_BOOK_AGAINST),
  };
}

export default function (data) {
  const medic = pickRandom(SEED.medics);
  const specialty = pickRandom(medic.specialties);
  const date = pickRandom(data.dates);
  const headers = authHeaders(data.receptionToken);

  const slotsRes = http.get(
    `${BASE_URL}/medics/${medic.medic_id}/available-slots?specialty_id=${specialty.specialty_id}&date=${date}&page_size=${AVAILABLE_SLOTS_PAGE_SIZE}`,
    { headers, tags: { endpoint: 'available_slots' } }
  );

  check(slotsRes, { 'available-slots request succeeded': (r) => r.status === 200 });

  const availableSlots = slotsRes.status === 200 ? slotsRes.json('items') : [];
  if (!availableSlots || availableSlots.length === 0) {
    bookingNoSlotsAvailable.add(1);
    sleep(Math.random() * 0.5 + 0.2);
    return;
  }

  // Deliberately the first slot, not a random one: with many VUs querying the same médico/day in
  // the same instant, picking the earliest listed slot maximizes the chance several VUs race for
  // the exact same one, which is the scenario this test exists to exercise.
  const startTime = availableSlots[0];
  const patientId = pickRandom(SEED.patient_ids);

  const bookingRes = http.post(
    `${BASE_URL}/appointments`,
    JSON.stringify({
      patient_id: patientId,
      medic_id: medic.medic_id,
      specialty_id: specialty.specialty_id,
      date,
      start_time: startTime,
    }),
    { headers, tags: { endpoint: 'create_appointment' } }
  );

  if (bookingRes.status === 201) {
    bookingSucceeded.add(1);
  } else if (bookingRes.status === 409) {
    bookingRejectedSlotTaken.add(1);
  } else {
    bookingUnexpectedError.add(1);
    console.error(`Unexpected booking response: ${bookingRes.status} ${bookingRes.body}`);
  }

  sleep(Math.random() * 0.5 + 0.2);
}
