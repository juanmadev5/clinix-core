"""One-time (idempotent) seed-data builder for the load-testing scenarios under load-testing/k6/.

Not application code - pure load-testing tooling. Talks to an already-running target (the local
distributed harness at https://localhost:8443 by default, or any other target passed via
--base-url/LOADTEST_BASE_URL) over plain HTTP exactly like any real API client, using the
documented, versioned REST contract (see clinix-core-server/README.md) - never a direct database
write, except where this script's own bootstrap step documents one explicitly.

The admin/reception/display/sys_admin accounts used to seed data are assumed to already exist on
the target with known-good passwords (see this repo's README for the local harness's own set) -
pass --admin-email/--admin-password (and the reception/display/sysadmin equivalents) or their
LOADTEST_* environment-variable counterparts to point this script at a different target's own
accounts. Defaults match the local harness's seed accounts, so running with no arguments at all
behaves exactly as before.

Creates (skipping anything that already exists, so re-running is safe):
  - A handful of institution specialties.
  - Several medic accounts, each with a Monday-Friday schedule and enabled specialties, so the
    appointment-booking scenario has a real, multi-day pool of bookable slots.
  - A consulting room number per medic, one corridor, and a médico-corridor assignment per medic,
    so the queue-websocket scenario has a real corridor to join.
  - A pool of patients for appointment-booking to book against.

Writes the resulting ids/credentials to load-testing/seed-data.json, which every k6 script reads
at init time.
"""

import argparse
import base64
import json
import os
import ssl
import time
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlencode

DEFAULT_BASE_URL = "https://localhost:8443/api/v1"
SEED_DATA_PATH = Path(__file__).resolve().parent.parent / "seed-data.json"

# Mutated once in main() from parsed CLI args/env vars before any request() call is made; the
# fallback values here keep the local harness's own untrusted mkcert certificate working if this
# module is ever imported without going through main() first.
BASE_URL = DEFAULT_BASE_URL
_ssl_context = ssl._create_unverified_context()

DEFAULT_ADMIN_EMAIL = "admin1@clinixcore.local"
DEFAULT_ADMIN_PASSWORD = "LoadTestAdmin!2026"
DEFAULT_RECEPTION_EMAIL = "loadtest-reception1@clinixcore.local"
DEFAULT_RECEPTION_PASSWORD = "LoadTestReception!2026"
DEFAULT_DISPLAY_EMAIL = "display1@clinixcore.local"
DEFAULT_DISPLAY_PASSWORD = "LoadTestDisplay!2026"
DEFAULT_SYSADMIN_EMAIL = "sysadmin@clinixcore.local"
DEFAULT_SYSADMIN_PASSWORD = "LoadTest!2026"

# medic1 is self-healing regardless of target: ensure_medic_account() creates it through the
# admin account's own privilege the first time login fails, so - unlike admin/reception/display -
# it never needs to already exist and isn't exposed as its own CLI/env parameter.
MEDIC1_EMAIL = "medic1@clinixcore.local"
MEDIC1_PASSWORD = "LoadTestMedic!2026"

# New médicos this script creates beyond the pre-existing medic1 - email/password/first+last name.
NEW_MEDIC_PASSWORD = "LoadTestMedic!2026"
NEW_MEDICS = [
    ("medic2@clinixcore.local", "Medic", "Two"),
    ("medic3@clinixcore.local", "Medic", "Three"),
    ("medic4@clinixcore.local", "Medic", "Four"),
    ("medic5@clinixcore.local", "Medic", "Five"),
]

SPECIALTY_NAMES = ["Clinica General", "Pediatria", "Cardiologia"]

# Each médico (by email) enabled for a set of (specialty name, consultation duration minutes).
MEDIC_SPECIALTY_ENABLEMENT = {
    "medic1@clinixcore.local": [("Clinica General", 20)],
    "medic2@clinixcore.local": [("Clinica General", 20), ("Pediatria", 30)],
    "medic3@clinixcore.local": [("Pediatria", 30)],
    "medic4@clinixcore.local": [("Cardiologia", 30)],
    "medic5@clinixcore.local": [("Cardiologia", 30), ("Clinica General", 25)],
}

WEEKDAY_SCHEDULE_BLOCK = {"start_time": "09:00:00", "end_time": "17:00:00"}
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"]

PATIENT_POOL_SIZE = 100

# Shared with AuthRateLimitingServiceCollectionExtensions.PermitLimit/Window - account
# creation/reset-password all draw from the same 10-requests/minute-per-IP budget, so this
# script backs off by a full window (plus a safety margin) rather than guessing a shorter delay.
RATE_LIMIT_BACKOFF_SECONDS = 65


def request(method, path, token=None, body=None, query=None):
    url = f"{BASE_URL}{path}"
    if query:
        url = f"{url}?{urlencode(query)}"

    data = None
    headers = {"Content-Type": "application/json"}
    if body is not None:
        data = json.dumps(body).encode("utf-8")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, data=data, headers=headers, method=method)

    while True:
        try:
            with urllib.request.urlopen(req, context=_ssl_context) as response:
                raw = response.read()
                return response.status, json.loads(raw) if raw else None
        except urllib.error.HTTPError as error:
            if error.code == 429:
                print(f"  rate-limited on {method} {path}, backing off {RATE_LIMIT_BACKOFF_SECONDS}s...")
                time.sleep(RATE_LIMIT_BACKOFF_SECONDS)
                continue
            raw = error.read()
            payload = json.loads(raw) if raw else None
            return error.code, payload


def decode_jwt_subject(token):
    payload_segment = token.split(".")[1]
    padded = payload_segment + "=" * (-len(payload_segment) % 4)
    claims = json.loads(base64.urlsafe_b64decode(padded))
    return claims["nameid"]


def login(email, password):
    status, payload = request("POST", "/auth/login", body={"email": email, "password": password})
    if status != 200:
        raise RuntimeError(f"Login failed for {email}: {status} {payload}")
    return payload["access_token"]


def ensure_medic_account(email, password, first_name, last_name, admin_token):
    try:
        return login(email, password)
    except RuntimeError:
        pass

    status, payload = request(
        "POST",
        "/users",
        token=admin_token,
        body={
            "first_name": first_name,
            "last_name": last_name,
            "email": email,
            "password": password,
            "role": "medic",
        },
    )
    if status != 201:
        raise RuntimeError(f"Failed to create médico {email}: {status} {payload}")
    print(f"  created médico {email}")
    return login(email, password)


def list_all_pages(path, token, query=None):
    items = []
    page = 1
    while True:
        page_query = dict(query or {})
        page_query.update({"page": page, "page_size": 100})
        status, payload = request("GET", path, token=token, query=page_query)
        if status != 200:
            raise RuntimeError(f"Failed to list {path}: {status} {payload}")
        items.extend(payload["items"])
        if page * payload["page_size"] >= payload["total_count"]:
            return items
        page += 1


def ensure_specialties(admin_token):
    existing = {item["name"]: item["specialty_id"] for item in list_all_pages("/specialties", admin_token)}
    specialty_ids = {}
    for name in SPECIALTY_NAMES:
        if name in existing:
            specialty_ids[name] = existing[name]
            continue
        status, payload = request("POST", "/specialties", token=admin_token, body={"name": name})
        if status != 201:
            raise RuntimeError(f"Failed to create specialty {name}: {status} {payload}")
        print(f"  created specialty {name}")
        specialty_ids[name] = payload["specialty_id"]
    return specialty_ids


def configure_medic(medic_id, medic_email, admin_token, specialty_ids):
    blocks = [{"day_of_week": day, **WEEKDAY_SCHEDULE_BLOCK} for day in WEEKDAYS]
    status, payload = request(
        "PUT", f"/medics/{medic_id}/schedule", token=admin_token, body={"blocks": blocks}
    )
    if status != 200:
        raise RuntimeError(f"Failed to set schedule for {medic_email}: {status} {payload}")

    enablements = [
        {"specialty_id": specialty_ids[name], "consultation_duration_minutes": duration}
        for name, duration in MEDIC_SPECIALTY_ENABLEMENT[medic_email]
    ]
    status, payload = request(
        "PUT", f"/medics/{medic_id}/specialties", token=admin_token, body={"specialties": enablements}
    )
    if status != 200:
        raise RuntimeError(f"Failed to enable specialties for {medic_email}: {status} {payload}")

    return [
        {"specialty_id": item["specialty_id"], "consultation_duration_minutes": item["consultation_duration_minutes"]}
        for item in payload
    ]


def assign_consulting_room_and_corridor(medic_id, medic_email, room_number, corridor_id, admin_token, display_token):
    status, payload = request(
        "PUT",
        f"/medics/{medic_id}/consulting-room-number",
        token=admin_token,
        body={"consulting_room_number": room_number},
    )
    if status != 200:
        raise RuntimeError(f"Failed to assign consulting room for {medic_email}: {status} {payload}")

    status, payload = request(
        "POST",
        f"/corridors/{corridor_id}/consulting-rooms",
        token=display_token,
        body={"number": room_number},
    )
    if status not in (201, 409):
        raise RuntimeError(f"Failed to register consulting room {room_number}: {status} {payload}")

    status, payload = request(
        "POST",
        f"/corridors/{corridor_id}/medic-assignments",
        token=display_token,
        body={"medic_id": medic_id},
    )
    if status != 201:
        raise RuntimeError(f"Failed to assign médico {medic_email} to corridor: {status} {payload}")


def ensure_corridor(display_token):
    existing = list_all_pages("/corridors", display_token)
    for corridor in existing:
        if corridor["name"] == "Pasillo Carga":
            return corridor["corridor_id"]

    status, payload = request("POST", "/corridors", token=display_token, body={"name": "Pasillo Carga"})
    if status != 201:
        raise RuntimeError(f"Failed to create corridor: {status} {payload}")
    print("  created corridor Pasillo Carga")
    return payload["corridor_id"]


def ensure_patients(reception_token):
    existing = list_all_pages("/patients", reception_token)
    existing_document_ids = {patient["document_id"] for patient in existing}

    patient_ids = [patient["patient_id"] for patient in existing if patient["document_id"].startswith("LOADTEST-")]
    needed = PATIENT_POOL_SIZE - len(patient_ids)
    if needed <= 0:
        return patient_ids[:PATIENT_POOL_SIZE]

    next_index = len(existing_document_ids) + 1
    created = 0
    while created < needed:
        document_id = f"LOADTEST-{next_index:06d}"
        next_index += 1
        if document_id in existing_document_ids:
            continue
        status, payload = request(
            "POST",
            "/patients",
            token=reception_token,
            body={
                "full_name": f"Load Test Patient {next_index}",
                "document_id": document_id,
                "date_of_birth": "1990-01-01",
                "phone": None,
            },
        )
        if status != 201:
            raise RuntimeError(f"Failed to create patient {document_id}: {status} {payload}")
        patient_ids.append(payload["patient_id"])
        created += 1
    print(f"  created {created} new patients (pool now {len(patient_ids)})")
    return patient_ids


def _parse_bool_env(name, default):
    value = os.environ.get(name)
    if value is None:
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


def _build_ssl_context(skip_verification):
    if skip_verification:
        return ssl._create_unverified_context()
    return ssl.create_default_context()


def parse_args():
    parser = argparse.ArgumentParser(
        description="Seed load-testing data (specialties/médicos/patients/corridor) against a "
        "running ClinixCore API target."
    )
    parser.add_argument(
        "--base-url",
        default=os.environ.get("LOADTEST_BASE_URL", DEFAULT_BASE_URL),
        help=f"API base URL, including the /api/v1 prefix (default: {DEFAULT_BASE_URL}).",
    )
    parser.add_argument(
        "--insecure-skip-tls-verify",
        dest="insecure_skip_tls_verify",
        action=argparse.BooleanOptionalAction,
        default=_parse_bool_env("LOADTEST_INSECURE_SKIP_TLS_VERIFY", True),
        help="Skip TLS certificate verification - needed for the local harness's untrusted "
        "mkcert certificate, not for a target with a real certificate (default: enabled).",
    )
    parser.add_argument(
        "--admin-email",
        default=os.environ.get("LOADTEST_ADMIN_EMAIL", DEFAULT_ADMIN_EMAIL),
        help="Email of an existing admin account on the target, used to create médicos and "
        "configure their schedule/specialties.",
    )
    parser.add_argument(
        "--admin-password",
        default=os.environ.get("LOADTEST_ADMIN_PASSWORD", DEFAULT_ADMIN_PASSWORD),
    )
    parser.add_argument(
        "--reception-email",
        default=os.environ.get("LOADTEST_RECEPTION_EMAIL", DEFAULT_RECEPTION_EMAIL),
        help="Email of an existing reception account on the target, used to create patients.",
    )
    parser.add_argument(
        "--reception-password",
        default=os.environ.get("LOADTEST_RECEPTION_PASSWORD", DEFAULT_RECEPTION_PASSWORD),
    )
    parser.add_argument(
        "--display-email",
        default=os.environ.get("LOADTEST_DISPLAY_EMAIL", DEFAULT_DISPLAY_EMAIL),
        help="Email of an existing display account on the target, used to create the corridor "
        "and médico-corridor assignments.",
    )
    parser.add_argument(
        "--display-password",
        default=os.environ.get("LOADTEST_DISPLAY_PASSWORD", DEFAULT_DISPLAY_PASSWORD),
    )
    parser.add_argument(
        "--sysadmin-email",
        default=os.environ.get("LOADTEST_SYSADMIN_EMAIL", DEFAULT_SYSADMIN_EMAIL),
        help="Email of an existing sys_admin account on the target, written to seed-data.json "
        "for the general-reads k6 scenario (not used by this script itself).",
    )
    parser.add_argument(
        "--sysadmin-password",
        default=os.environ.get("LOADTEST_SYSADMIN_PASSWORD", DEFAULT_SYSADMIN_PASSWORD),
    )
    return parser.parse_args()


def main():
    args = parse_args()

    global BASE_URL, _ssl_context
    BASE_URL = args.base_url
    _ssl_context = _build_ssl_context(args.insecure_skip_tls_verify)

    tls_state = "skipped" if args.insecure_skip_tls_verify else "enforced"
    print(f"Target: {BASE_URL} (TLS certificate verification {tls_state})")

    print("Logging in seed accounts...")
    admin_token = login(args.admin_email, args.admin_password)
    reception_token = login(args.reception_email, args.reception_password)
    display_token = login(args.display_email, args.display_password)

    print("Ensuring specialties...")
    specialty_ids = ensure_specialties(admin_token)

    print("Ensuring médico accounts...")
    medics = [(MEDIC1_EMAIL, MEDIC1_PASSWORD, "Medic", "One")]
    for email, first_name, last_name in NEW_MEDICS:
        medics.append((email, NEW_MEDIC_PASSWORD, first_name, last_name))

    medic_tokens = {}
    for email, password, first_name, last_name in medics:
        medic_tokens[email] = ensure_medic_account(email, password, first_name, last_name, admin_token)

    print("Resolving médico ids and configuring schedules/specialties...")
    # The id claim is embedded in the médico's own JWT (ClaimTypes.NameIdentifier) - decode it
    # rather than adding a GET-by-id endpoint that doesn't otherwise exist yet.
    medic_ids = {email: decode_jwt_subject(token) for email, token in medic_tokens.items()}

    seeded_medics = []
    for email, _password, _first, _last in medics:
        medic_id = medic_ids[email]
        enabled = configure_medic(medic_id, email, admin_token, specialty_ids)
        seeded_medics.append({"medic_id": medic_id, "email": email, "specialties": enabled})

    print("Ensuring corridor and médico-corridor assignments...")
    corridor_id = ensure_corridor(display_token)
    for index, medic in enumerate(seeded_medics):
        assign_consulting_room_and_corridor(
            medic["medic_id"], medic["email"], 101 + index, corridor_id, admin_token, display_token
        )

    print("Ensuring patient pool...")
    patient_ids = ensure_patients(reception_token)

    seed_data = {
        "base_url": BASE_URL,
        "credentials": {
            "admin": {"email": args.admin_email, "password": args.admin_password},
            "reception": {"email": args.reception_email, "password": args.reception_password},
            "display": {"email": args.display_email, "password": args.display_password},
            "sysadmin": {"email": args.sysadmin_email, "password": args.sysadmin_password},
            "medic": {"email": MEDIC1_EMAIL, "password": MEDIC1_PASSWORD},
        },
        "specialties": [{"specialty_id": specialty_id, "name": name} for name, specialty_id in specialty_ids.items()],
        "medics": seeded_medics,
        "corridor_id": corridor_id,
        "patient_ids": patient_ids,
    }

    SEED_DATA_PATH.write_text(json.dumps(seed_data, indent=2))
    print(f"Wrote {SEED_DATA_PATH}")


if __name__ == "__main__":
    main()
