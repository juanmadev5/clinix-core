/** Mirrors clinix-core-server's `PUT /api/v1/medics/{medic_id}/specialties` validator exactly
 * (inclusive bounds), so the specialty-enablement form's Zod schema never accepts a duration the
 * server would reject anyway. */
export const MINIMUM_CONSULTATION_DURATION_MINUTES = 5
export const MAXIMUM_CONSULTATION_DURATION_MINUTES = 240
