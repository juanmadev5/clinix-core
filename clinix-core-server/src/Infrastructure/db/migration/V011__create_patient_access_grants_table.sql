CREATE TABLE patient_access_grants
(
    id              uuid PRIMARY KEY,
    patient_id      uuid NOT NULL REFERENCES patients (id),
    grantee_user_id uuid NOT NULL REFERENCES users (id),
    granted_by      uuid NOT NULL REFERENCES users (id),
    granted_at      timestamptz NOT NULL,

    -- Backs both "no duplicate grant row for the same pair" and the idempotent-grant semantics at
    -- the database level - a concurrent request racing past PatientAccessGrantService's own
    -- pre-check is rejected here, but PatientAccessGrantRepository.AddAsync treats that rejection
    -- as a silent no-op rather than an error, since granting already-granted access is intended to
    -- be idempotent, not a conflict.
    UNIQUE (patient_id, grantee_user_id)
);
