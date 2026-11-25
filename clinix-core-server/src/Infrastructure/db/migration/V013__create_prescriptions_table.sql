CREATE TABLE prescriptions
(
    id                   uuid PRIMARY KEY,
    patient_id           uuid NOT NULL REFERENCES patients (id),
    appointment_id       uuid NULL REFERENCES appointments (id),
    author_id            uuid NOT NULL REFERENCES users (id),
    medication           varchar(200) NOT NULL,
    dosage               varchar(200) NOT NULL,
    duration_description varchar(200) NOT NULL,
    created_at           timestamptz NOT NULL
);

CREATE INDEX prescriptions_patient_id_created_at_idx ON prescriptions (patient_id, created_at DESC);
