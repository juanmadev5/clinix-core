import { create } from 'zustand'
import type { AuthSession, AuthenticatedUser } from '../types/auth.types'

interface AuthStoreState {
  user: AuthenticatedUser | null
  accessToken: string | null
  setSession: (session: AuthSession) => void
  clearSession: () => void
}

/**
 * Holds the authenticated session in memory only, per coding-standards.md's stated JWT-storage
 * decision - never persisted to localStorage/sessionStorage. A hard page reload loses this
 * state and requires logging in again; that's an accepted, documented trade-off, not a bug.
 */
export const useAuthStore = create<AuthStoreState>((set) => ({
  user: null,
  accessToken: null,
  setSession: (session) => set({ user: session.user, accessToken: session.accessToken }),
  clearSession: () => set({ user: null, accessToken: null }),
}))
