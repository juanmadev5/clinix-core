CREATE TABLE medic_schedule_blocks
(
    id          uuid PRIMARY KEY,
    medic_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day_of_week varchar(20) NOT NULL,
    start_time  time NOT NULL,
    end_time    time NOT NULL,
    CHECK (start_time < end_time)
);

CREATE INDEX medic_schedule_blocks_medic_id_idx ON medic_schedule_blocks (medic_id);
