/** clinix-core-server's generic 400 error code, returned by every endpoint's request-validation
 * failure - shared across every feature. */
export const VALIDATION_FAILED_CODE = 'VALIDATION_FAILED'

/** Raised client-side only, when a service call fails in a way that doesn't carry one of the
 * backend's own documented error codes (e.g. a genuinely unexpected exception). */
export const UNKNOWN_ERROR_CODE = 'UNKNOWN_ERROR'
