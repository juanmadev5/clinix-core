/** clinix-core-server's 403 error code for `POST /api/v1/users` when the acting user's role isn't
 * allowed to create an account with the requested role - including creation's own one-time-ever
 * (sys_admin) / no-admin-exists-anywhere (medic) gates, which the UI can't pre-check client-side. */
export const USER_CREATION_NOT_ALLOWED_CODE = 'USER_CREATION_NOT_ALLOWED'

/** clinix-core-server's 409 error code for `POST /api/v1/users` when the requested email already
 * belongs to an existing account. */
export const EMAIL_ALREADY_REGISTERED_CODE = 'EMAIL_ALREADY_REGISTERED'

/** clinix-core-server's 403 error code for deactivate/reactivate when the acting role doesn't
 * outrank the target's role, or the target is the acting user's own account. */
export const USER_STATUS_CHANGE_NOT_ALLOWED_CODE = 'USER_STATUS_CHANGE_NOT_ALLOWED'

/** clinix-core-server's 403 error code for reset-password when the acting role doesn't outrank
 * the target's role, or the target is the acting user's own account. */
export const USER_PASSWORD_RESET_NOT_ALLOWED_CODE = 'USER_PASSWORD_RESET_NOT_ALLOWED'

/** clinix-core-server's 404 error code when a target user id doesn't resolve to an existing
 * account - shared verbatim by deactivate/reactivate/reset-password. */
export const USER_NOT_FOUND_CODE = 'USER_NOT_FOUND'

/** clinix-core-server's 409 error code when deactivating an account that's already deactivated. */
export const USER_ALREADY_DEACTIVATED_CODE = 'USER_ALREADY_DEACTIVATED'

/** clinix-core-server's 409 error code when reactivating an account that's already active. */
export const USER_ALREADY_ACTIVE_CODE = 'USER_ALREADY_ACTIVE'
