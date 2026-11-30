/** clinix-core-server's 403 error code, shared by `MedicSchedulesController`/
 * `MedicSpecialtiesController`, when the acting role/institution-mode combination isn't allowed
 * to view/configure the given médico (coarse role check passed, but `MedicAccessGuard`'s
 * mode-derived rule rejected it). */
export const MEDIC_CONFIGURATION_NOT_ALLOWED_CODE = 'MEDIC_CONFIGURATION_NOT_ALLOWED'

/** clinix-core-server's 404 error code when the `{medic_id}` path parameter doesn't resolve to
 * an existing account with role `medic` - only resolved after the permission check already
 * passed, so this never reveals a médico's existence to an unauthorized caller. */
export const MEDIC_NOT_FOUND_CODE = 'MEDIC_NOT_FOUND'

/** clinix-core-server's 400 error code for `PUT /api/v1/medics/{medic_id}/schedule` when two
 * blocks on the same day overlap (back-to-back blocks are not considered overlapping). */
export const SCHEDULE_BLOCK_OVERLAP_CODE = 'SCHEDULE_BLOCK_OVERLAP'

/** clinix-core-server's 400 error code for `PUT /api/v1/medics/{medic_id}/specialties` when a
 * `specialty_id` doesn't exist in the institution's own specialty list. */
export const UNKNOWN_SPECIALTY_CODE = 'UNKNOWN_SPECIALTY'
