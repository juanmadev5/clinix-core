import { create } from 'zustand'
import type { AuthSession, AuthenticatedUser } from '../types/auth.types'

interface AuthStoreState {
  user: AuthenticatedUser | null
  accessToken: string | null
  /** True while the signed-in account still has to replace a reset/temporary password - drives
   * the route guard that confines the session to the change-password screen. */
  mustChangePassword: boolean
  setSession: (session: AuthSession) => void
  clearSession: () => void
  /** Raised by the API safety net when any call answers `403 PASSWORD_CHANGE_REQUIRED`, even
   * though the session itself didn't report a pending change (e.g. a reset done mid-session). */
  markPasswordChangeRequired: () => void
  /** Cleared once the account's password was actually changed. */
  markPasswordChanged: () => void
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
  mustChangePassword: false,
  setSession: (session) =>
    set({ user: session.user, accessToken: session.accessToken, mustChangePassword: session.mustChangePassword }),
  clearSession: () => set({ user: null, accessToken: null, mustChangePassword: false }),
  markPasswordChangeRequired: () => set({ mustChangePassword: true }),
  markPasswordChanged: () => set({ mustChangePassword: false }),
}))
