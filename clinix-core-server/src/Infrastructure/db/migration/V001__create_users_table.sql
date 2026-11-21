CREATE TABLE users
(
    id            uuid PRIMARY KEY,
    email         varchar(320) NOT NULL UNIQUE,
    password_hash varchar(255) NOT NULL,
    role          varchar(20) NOT NULL,
    created_by    uuid NULL REFERENCES users (id),
    created_at    timestamptz NOT NULL DEFAULT now()
);
