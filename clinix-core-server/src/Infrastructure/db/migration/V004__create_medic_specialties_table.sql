CREATE TABLE medic_specialties
(
    id                            uuid PRIMARY KEY,
    medic_id                      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    specialty_id                  uuid NOT NULL REFERENCES specialties (id) ON DELETE CASCADE,
    consultation_duration_minutes integer NOT NULL CHECK (consultation_duration_minutes BETWEEN 5 AND 240),
    UNIQUE (medic_id, specialty_id)
);

CREATE INDEX medic_specialties_medic_id_idx ON medic_specialties (medic_id);
