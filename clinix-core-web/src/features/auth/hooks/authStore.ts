import { create } from 'zustand'
import type { AuthSession, AuthenticatedUser } from '../types/auth.types'

interface AuthStoreState {
  user: AuthenticatedUser | null
  accessToken: string | null
  setSession: (session: AuthSession) => void
  clearSession: () => void
}

/**
 * Holds the authenticated session in memory only - the access token itself is never persisted to
 * localStorage/sessionStorage, since anything stored there is readable by any script running on
 * the page, so a single XSS would be enough to exfiltrate a bearer token. A hard page reload
 * still clears this in-memory store, but no longer forces a fresh login: as long as
 * the `httpOnly` refresh-token cookie is still valid, `useSessionLifecycle`'s mount-time restore
 * silently calls `refresh` and repopulates this store with a new session.
 */
export const useAuthStore = create<AuthStoreState>((set) => ({
  user: null,
  accessToken: null,
  setSession: (session) => set({ user: session.user, accessToken: session.accessToken }),
  clearSession: () => set({ user: null, accessToken: null }),
}))
