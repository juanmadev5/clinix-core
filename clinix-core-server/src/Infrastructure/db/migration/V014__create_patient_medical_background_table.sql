CREATE TABLE patient_medical_background_entries
(
    id          uuid PRIMARY KEY,
    patient_id  uuid NOT NULL REFERENCES patients (id),
    type        varchar(20) NOT NULL,
    description varchar(500) NOT NULL,
    author_id   uuid NOT NULL REFERENCES users (id),
    created_at  timestamptz NOT NULL,
    is_active   boolean NOT NULL DEFAULT true
);

CREATE INDEX patient_medical_background_entries_patient_id_created_at_idx ON patient_medical_background_entries (patient_id, created_at DESC);
