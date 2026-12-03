/** clinix-core-server's 404 error code when no patient matches the looked-up document id, or the
 * `patient_id` of a grant call doesn't exist. */
export const PATIENT_NOT_FOUND_CODE = 'PATIENT_NOT_FOUND'

/** clinix-core-server's 400 error code when the grantee isn't an existing `medic`/`special`
 * account - a nonexistent id and an account of any other role are rejected identically. */
export const PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE_CODE = 'PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE'

/** clinix-core-server's 403 error code for granting/revoking in independent mode, where the lone
 * médico's access is automatic and nothing is grantable. */
export const PATIENT_ACCESS_GRANT_NOT_ALLOWED_CODE = 'PATIENT_ACCESS_GRANT_NOT_ALLOWED'
