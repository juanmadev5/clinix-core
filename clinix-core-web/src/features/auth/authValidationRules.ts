/** Mirrors clinix-core-server's `LoginRequestValidator.MaximumPasswordLength` - BCrypt silently
 * truncates input beyond 72 bytes, so the backend rejects anything longer up front. Shared by
 * the login form's Zod schema and the mock service's own validation, so both always agree. */
export const MAXIMUM_PASSWORD_LENGTH = 72

/** Mirrors clinix-core-server's `ChangePasswordRequestValidator` minimum for `new_password` - the
 * same bound account creation enforces. */
export const MINIMUM_PASSWORD_LENGTH = 8
