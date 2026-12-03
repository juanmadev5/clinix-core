import type { AuthSession, ChangePasswordInput, LoginCredentials } from '../types/auth.types'

/**
 * One method per `clinix-core-server` auth endpoint this feature needs. `HttpAuthService` is the
 * real `fetch`-based implementation; any future alternative implementation satisfies this exact
 * same interface, so swapping one for the other is a one-line change in `services/index.ts` - no
 * hook or component changes.
 */
export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthSession>
  /** Rotates the HttpOnly refresh-token cookie `clinix-core-server` set on login and returns a
   * fresh session built from the new access token it hands back - same response shape as login. */
  refresh(): Promise<AuthSession>
  /** Revokes the current session server-side and clears the refresh-token cookie. */
  logout(): Promise<void>
  /** Replaces the signed-in account's own password - the one call still allowed while a forced
   * change is pending. Server-side it also revokes every refresh session of the account,
   * including the current one. */
  changePassword(input: ChangePasswordInput, accessToken: string): Promise<void>
}
