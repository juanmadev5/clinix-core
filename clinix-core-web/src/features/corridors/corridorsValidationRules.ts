/** Mirrors clinix-core-server's `CreateCorridorRequestValidator`: a non-empty name up to 100
 * characters. */
export const MAXIMUM_CORRIDOR_NAME_LENGTH = 100

/** Mirrors clinix-core-server's `CreateConsultingRoomRequestValidator`: a positive integer. */
export const MINIMUM_CONSULTING_ROOM_NUMBER = 1

/** A corridor id is always a canonical UUID (the backend's `Guid`) - anything else read from the
 * URL is rejected before a request, or a hub group join, is built from it. */
const CORRIDOR_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidCorridorId(corridorId: string | undefined): corridorId is string {
  return corridorId !== undefined && CORRIDOR_ID_PATTERN.test(corridorId)
}
