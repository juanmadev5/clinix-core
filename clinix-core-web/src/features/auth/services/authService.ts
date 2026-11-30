import type { AuthSession, LoginCredentials } from '../types/auth.types'

/**
 * One method per `clinix-core-server` auth endpoint this feature needs. `HttpAuthService` is the
 * real `fetch`-based implementation; any future alternative implementation satisfies this exact
 * same interface, so swapping one for the other is a one-line change in `services/index.ts` - no
 * hook or component changes.
 */
export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthSession>
}
