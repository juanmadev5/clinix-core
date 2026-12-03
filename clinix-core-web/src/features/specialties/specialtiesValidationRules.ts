/** Mirrors clinix-core-server's specialty-name validator exactly, so the create-specialty form's
 * Zod schema never accepts something the server would reject anyway. */
export const MAXIMUM_SPECIALTY_NAME_LENGTH = 100
