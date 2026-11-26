import type { AuthSession, LoginCredentials } from '../types/auth.types'

/**
 * One method per `clinix-core-server` auth endpoint this feature needs. Today's implementation
 * (`MockAuthService`) returns realistic mock data; a future `fetch`-based implementation
 * satisfies this exact same interface, so swapping one for the other is a one-line change in
 * `services/index.ts` - no hook or component changes.
 */
export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthSession>
}
