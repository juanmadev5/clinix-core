/** clinix-core-server's 401 error code for an unknown email, a wrong password, or a
 * deactivated account - all three collapse into this exact same code/response shape. */
export const INVALID_CREDENTIALS_CODE = 'INVALID_CREDENTIALS'

/** clinix-core-server's 403 error code for every authenticated call except
 * `POST /api/v1/auth/change-password` while the account still has a pending forced password
 * change (a freshly created or reset account). */
export const PASSWORD_CHANGE_REQUIRED_CODE = 'PASSWORD_CHANGE_REQUIRED'
