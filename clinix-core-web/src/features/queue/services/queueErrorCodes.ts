/** clinix-core-server's 403 error code when a médico acts on (or reads) another médico's queue. */
export const QUEUE_ACTION_NOT_ALLOWED_CODE = 'QUEUE_ACTION_NOT_ALLOWED'

/** clinix-core-server's 409 error code for call-next while the médico is still attending someone. */
export const MEDIC_ALREADY_ATTENDING_CODE = 'MEDIC_ALREADY_ATTENDING'

/** clinix-core-server's 404 error code for call-next when nobody is left waiting today. */
export const NO_APPOINTMENT_WAITING_CODE = 'NO_APPOINTMENT_WAITING'

/** clinix-core-server's 409 error code for complete when the appointment isn't in progress (e.g.
 * it was already completed from another tab). */
export const APPOINTMENT_NOT_IN_PROGRESS_CODE = 'APPOINTMENT_NOT_IN_PROGRESS'

/** clinix-core-server's 404 error code for complete when the appointment doesn't exist. */
export const APPOINTMENT_NOT_FOUND_CODE = 'APPOINTMENT_NOT_FOUND'

/** clinix-core-server's 404 error code for a corridor queue read against an unknown corridor. */
export const CORRIDOR_NOT_FOUND_CODE = 'CORRIDOR_NOT_FOUND'
