ALTER TABLE patients
    ADD COLUMN document_id varchar(50) NOT NULL;

CREATE UNIQUE INDEX patients_document_id_lower_idx ON patients (lower(document_id));
