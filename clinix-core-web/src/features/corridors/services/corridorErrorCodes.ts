/** clinix-core-server's 404 error code for any action against a corridor id that doesn't exist. */
export const CORRIDOR_NOT_FOUND_CODE = 'CORRIDOR_NOT_FOUND'

/** clinix-core-server's 409 error code for `POST /api/v1/corridors/{id}/consulting-rooms` when the
 * number is already registered - in any corridor, since room numbers are unique institution-wide. */
export const CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED_CODE = 'CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED'

/** clinix-core-server's 400 error code for `POST /api/v1/corridors/{id}/medic-assignments` when the
 * médico has no consulting room number assigned (e.g. it was cleared after the picker loaded). */
export const MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE = 'MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT'

/** clinix-core-server's 404 error code for the same endpoint when `medic_id` doesn't resolve to an
 * existing médico account. */
export const MEDIC_NOT_FOUND_CODE = 'MEDIC_NOT_FOUND'
