CREATE TABLE consultorios
(
    id          uuid PRIMARY KEY,
    corridor_id uuid NOT NULL REFERENCES corridors (id),
    number      integer NOT NULL,
    created_by  uuid NOT NULL REFERENCES users (id),
    created_at  timestamptz NOT NULL
);

CREATE INDEX consultorios_corridor_id_idx ON consultorios (corridor_id);

-- Unique across the whole institution, not just within the one corridor it belongs to - two
-- corridors can never contain a room with the same physical number.
CREATE UNIQUE INDEX consultorios_number_idx ON consultorios (number);
