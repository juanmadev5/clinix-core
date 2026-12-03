/** Mirrors clinix-core-server's `PUT /api/v1/medics/{medic_id}/specialties` validator exactly
 * (inclusive bounds), so the specialty-enablement form's Zod schema never accepts a duration the
 * server would reject anyway. */
export const MINIMUM_CONSULTATION_DURATION_MINUTES = 5
export const MAXIMUM_CONSULTATION_DURATION_MINUTES = 240

/** Mirrors `AssignConsultingRoomNumberRequestValidator`: a consulting room number, when given,
 * must be a positive integer. The upper bound is the wire format's own (int32), not a business
 * rule. */
export const MINIMUM_CONSULTING_ROOM_NUMBER = 1
export const MAXIMUM_CONSULTING_ROOM_NUMBER = 2_147_483_647
