/** clinix-core-server's generic 400 error code, returned by every endpoint's request-validation
 * failure - shared across every feature. */
export const VALIDATION_FAILED_CODE = 'VALIDATION_FAILED'

/** Raised client-side only, when a service call fails in a way that doesn't carry one of the
 * backend's own documented error codes (e.g. a genuinely unexpected exception). */
export const UNKNOWN_ERROR_CODE = 'UNKNOWN_ERROR'

/** clinix-core-server's generic 429 error code, returned by every rate-limited endpoint (login,
 * user creation/account management, specialty creation) once its own per-caller-IP limit is
 * exceeded - shared across every feature that hits a rate-limited endpoint. */
export const RATE_LIMIT_EXCEEDED_CODE = 'RATE_LIMIT_EXCEEDED'
