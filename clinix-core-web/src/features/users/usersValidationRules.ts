/** Mirrors clinix-core-server's `CreateUserRequestValidator` exactly, so the create-account
 * form's Zod schema never accepts something the server would reject anyway. */
export const MINIMUM_PASSWORD_LENGTH = 8

/** BCrypt silently truncates input beyond 72 bytes, so the backend rejects anything longer up
 * front - same bound the login form already mirrors in `authValidationRules.ts`. */
export const MAXIMUM_PASSWORD_LENGTH = 72

export const MAXIMUM_NAME_LENGTH = 100
