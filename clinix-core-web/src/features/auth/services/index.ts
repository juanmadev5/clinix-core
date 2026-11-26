import type { AuthService } from './authService'
import { MockAuthService } from './mockAuthService'

// The one line that changes once clinix-core-server's login endpoint is wired up for real:
// swap MockAuthService for a fetch-based implementation satisfying the same AuthService
// interface. Nothing above this file (hooks, components) needs to change.
export const authService: AuthService = new MockAuthService()

export type { AuthService } from './authService'
