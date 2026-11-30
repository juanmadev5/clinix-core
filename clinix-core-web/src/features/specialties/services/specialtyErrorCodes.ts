/** clinix-core-server's 403 error code for `POST /api/v1/specialties` when the acting role/
 * institution-mode combination isn't allowed to create a specialty (coarse role check passed,
 * but the mode-derived rule rejected it - e.g. a medic in clinic mode). */
export const SPECIALTY_CREATION_NOT_ALLOWED_CODE = 'SPECIALTY_CREATION_NOT_ALLOWED'

/** clinix-core-server's 409 error code for `POST /api/v1/specialties` when the requested name is
 * already registered (deduplicated case-insensitively). */
export const SPECIALTY_NAME_ALREADY_REGISTERED_CODE = 'SPECIALTY_NAME_ALREADY_REGISTERED'
