ALTER TABLE consultorios
    RENAME TO consulting_rooms;

ALTER INDEX consultorios_corridor_id_idx RENAME TO consulting_rooms_corridor_id_idx;

ALTER INDEX consultorios_number_idx RENAME TO consulting_rooms_number_idx;

ALTER TABLE users
    RENAME COLUMN consultorio_number TO consulting_room_number;
