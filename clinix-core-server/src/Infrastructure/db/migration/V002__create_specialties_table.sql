CREATE TABLE specialties
(
    id         uuid PRIMARY KEY,
    name       varchar(100) NOT NULL,
    created_by uuid NOT NULL REFERENCES users (id),
    created_at timestamptz NOT NULL
);

CREATE UNIQUE INDEX specialties_name_lower_idx ON specialties (lower(name));
