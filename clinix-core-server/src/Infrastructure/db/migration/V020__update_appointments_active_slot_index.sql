-- Appointment.Status now also includes InProgress/Completed (waiting-room queue flow), not just
-- Scheduled/Cancelled. The active-slot index must keep covering every status except Cancelled, so
-- a slot a médico has already started or finished attending still can't be double-booked by a new
-- appointment at the exact same médico/date/start-time.
DROP INDEX appointments_medic_date_start_time_active_idx;

CREATE UNIQUE INDEX appointments_medic_date_start_time_active_idx
    ON appointments (medic_id, date, start_time)
    WHERE status != 'Cancelled';

-- Enforces "at most one in-progress appointment per médico at a time" at the database level too -
-- defense-in-depth against two concurrent call-next requests for the same médico racing past the
-- application-level check.
CREATE UNIQUE INDEX appointments_medic_in_progress_active_idx
    ON appointments (medic_id)
    WHERE status = 'InProgress';
