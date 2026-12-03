-- Backs the patient registry's free-text search (case-insensitive "contains" on full name or
-- document id). A plain btree index can't serve an ILIKE '%term%' pattern; pg_trgm's GIN operator
-- class can. pg_trgm ships with the official postgres image as a trusted contrib extension, so the
-- database owner can create it without superuser rights.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX patients_full_name_trgm_idx ON patients USING gin (full_name gin_trgm_ops);

CREATE INDEX patients_document_id_trgm_idx ON patients USING gin (document_id gin_trgm_ops);
