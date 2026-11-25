CREATE TABLE patient_attachments
(
    id              uuid PRIMARY KEY,
    patient_id      uuid NOT NULL REFERENCES patients (id),
    author_id       uuid NOT NULL REFERENCES users (id),
    file_name       varchar(255) NOT NULL,
    content_type    varchar(100) NOT NULL,
    file_size_bytes bigint NOT NULL,
    storage_key     varchar(500) NOT NULL,
    created_at      timestamptz NOT NULL
);

CREATE INDEX patient_attachments_patient_id_created_at_idx ON patient_attachments (patient_id, created_at DESC);
