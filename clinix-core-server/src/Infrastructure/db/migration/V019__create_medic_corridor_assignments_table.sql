CREATE TABLE medic_corridor_assignments
(
    id          uuid PRIMARY KEY,
    medic_id    uuid NOT NULL REFERENCES users (id),
    corridor_id uuid NOT NULL REFERENCES corridors (id),
    assigned_by uuid NOT NULL REFERENCES users (id),
    assigned_at timestamptz NOT NULL
);

CREATE INDEX medic_corridor_assignments_corridor_id_idx ON medic_corridor_assignments (corridor_id);

-- A médico works out of exactly one corridor at a time - re-assigning deletes the prior row
-- before inserting the new one (see MedicCorridorAssignmentRepository.AssignAsync), so this index
-- only ever needs to reject two concurrent inserts for the same médico racing each other.
CREATE UNIQUE INDEX medic_corridor_assignments_medic_id_idx ON medic_corridor_assignments (medic_id);
