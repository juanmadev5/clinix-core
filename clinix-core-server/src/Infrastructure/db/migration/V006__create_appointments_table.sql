CREATE TABLE appointments
(
    id           uuid PRIMARY KEY,
    patient_id   uuid NOT NULL REFERENCES patients (id),
    medic_id     uuid NOT NULL REFERENCES users (id),
    specialty_id uuid NOT NULL REFERENCES specialties (id),
    date         date NOT NULL,
    start_time   time NOT NULL,
    end_time     time NOT NULL,
    status       varchar(20) NOT NULL,
    created_by   uuid NOT NULL REFERENCES users (id),
    created_at   timestamptz NOT NULL,
    CHECK (start_time < end_time)
);

CREATE INDEX appointments_medic_id_date_idx ON appointments (medic_id, date);

-- Partial (status-scoped, not btree_gist-based) unique index: defense-in-depth against two
-- concurrent requests racing for the exact same médico/date/start-time slot, the same level of
-- protection medic_schedule_blocks' own precedent settled for - full overlap enforcement at the
-- database level would need btree_gist, out of scope here just as it was there. Scoped to
-- status = 'Scheduled' only, so cancelling an appointment frees its slot for a new booking instead
-- of permanently reserving it.
CREATE UNIQUE INDEX appointments_medic_date_start_time_active_idx
    ON appointments (medic_id, date, start_time)
    WHERE status = 'Scheduled';
