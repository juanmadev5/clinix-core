CREATE TABLE consultation_notes
(
    id             uuid PRIMARY KEY,
    patient_id     uuid NOT NULL REFERENCES patients (id),
    appointment_id uuid NULL REFERENCES appointments (id),
    author_id      uuid NOT NULL REFERENCES users (id),
    content        text NOT NULL,
    created_at     timestamptz NOT NULL
);

CREATE INDEX consultation_notes_patient_id_created_at_idx ON consultation_notes (patient_id, created_at DESC);
