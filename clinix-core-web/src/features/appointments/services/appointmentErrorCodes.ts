/** clinix-core-server's documented error codes for the turnos endpoints - see
 * `AppointmentsController`/`MedicAvailableSlotsController` and their respective
 * `*ExceptionHandler`s for where each one is raised. */

/** 404 - `GET .../available-slots`, `POST /api/v1/appointments` when `medic_id` doesn't exist. */
export const MEDIC_NOT_FOUND_CODE = 'MEDIC_NOT_FOUND'

/** 404 - the médico exists but doesn't have the requested specialty enabled. */
export const MEDIC_SPECIALTY_NOT_ENABLED_CODE = 'MEDIC_SPECIALTY_NOT_ENABLED'

/** 404 - `POST /api/v1/appointments` when `patient_id` doesn't exist. */
export const PATIENT_NOT_FOUND_CODE = 'PATIENT_NOT_FOUND'

/** 400 - the requested date/start_time isn't one of the médico's actually calculated slots
 * (off-grid, not a validation-shape failure). */
export const INVALID_APPOINTMENT_SLOT_CODE = 'INVALID_APPOINTMENT_SLOT'

/** 409 - the requested slot is grid-valid but already booked by another appointment, a real race
 * rather than a bug - shown as a normal booking conflict. */
export const APPOINTMENT_SLOT_UNAVAILABLE_CODE = 'APPOINTMENT_SLOT_UNAVAILABLE'

/** 403 - the acting role isn't allowed to book/cancel/reschedule under the current institution
 * mode; see `appointmentAccessRules.ts`. */
export const APPOINTMENT_ACTION_NOT_ALLOWED_CODE = 'APPOINTMENT_ACTION_NOT_ALLOWED'

/** 404 - `cancel`/`reschedule` on an appointment id that doesn't exist. */
export const APPOINTMENT_NOT_FOUND_CODE = 'APPOINTMENT_NOT_FOUND'

/** 409 - `cancel`/`reschedule` on an appointment that's already cancelled. */
export const APPOINTMENT_ALREADY_CANCELLED_CODE = 'APPOINTMENT_ALREADY_CANCELLED'
