CREATE TABLE patients
(
    id            uuid PRIMARY KEY,
    full_name     varchar(200) NOT NULL,
    date_of_birth date NOT NULL,
    phone         varchar(20) NULL,
    created_by    uuid NOT NULL REFERENCES users (id),
    created_at    timestamptz NOT NULL
);
