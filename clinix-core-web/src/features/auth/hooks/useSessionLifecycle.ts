import { useEffect, useState } from 'react'
import { setApiErrorListener, setUnauthorizedHandler } from '../../../shared/api/httpClient'
import { decodeJwtPayload } from '../../../shared/lib/jwt'
import { PASSWORD_CHANGE_REQUIRED_CODE } from '../services/authErrorCodes'
import { extractExpClaim } from '../services/jwtClaims'
import { refreshSessionOnce } from '../services/sessionRefresh'
import { useAuthStore } from './authStore'

/** Renew somewhat before the access token's actual expiry (15 min from clinix-core-server), to
 * leave headroom for request latency so a proactive refresh never races the token's real
 * deadline. */
const PROACTIVE_REFRESH_BUFFER_MS = 60_000
const NO_DELAY_MS = 0

interface UseSessionLifecycleResult {
  /** True while the mount-time restore attempt (via the refresh-token cookie) is in flight. */
  isRestoringSession: boolean
}

/**
 * Owns the authenticated session's entire lifecycle beyond the login/logout calls themselves,
 * meant to be mounted exactly once (in `App.tsx`) rather than per `useAuth()` call site:
 * - On mount, attempts to silently restore a session from the HttpOnly refresh-token cookie
 *   `clinix-core-server` sets on login - this is what lets a hard page reload skip a fresh login
 *   while the cookie's 7-day window is still valid.
 * - Reschedules a proactive background refresh every time the access token changes, so the
 *   session renews itself before the 15-minute access token actually expires.
 * - Registers the shared API client's reactive 401 handler, so any request that hits a stale
 *   token gets one refresh-and-retry attempt automatically.
 * - Registers the shared API client's error listener as a safety net for a pending forced
 *   password change the session didn't know about: any `403 PASSWORD_CHANGE_REQUIRED` flags the
 *   session, which the route guard then confines to the change-password screen.
 *
 * Every refresh this hook triggers goes through `refreshSessionOnce`'s single-flight guard, so a
 * proactive refresh and a reactive one never race `clinix-core-server`'s one-shot refresh-token
 * rotation.
 */
export function useSessionLifecycle(): UseSessionLifecycleResult {
  const accessToken = useAuthStore((state) => state.accessToken)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const markPasswordChangeRequired = useAuthStore((state) => state.markPasswordChangeRequired)
  const [isRestoringSession, setIsRestoringSession] = useState(true)

  // Mount-time restore attempt - runs exactly once, regardless of how many times setSession's
  // own reference changes, since this isn't meant to repeat.
  useEffect(() => {
    let isMounted = true

    void refreshSessionOnce().then((session) => {
      if (!isMounted) {
        return
      }
      if (session) {
        setSession(session)
      }
      setIsRestoringSession(false)
    })

    return () => {
      isMounted = false
    }
  }, [setSession])

  // Proactive background refresh, rescheduled every time the access token changes (after
  // restore, after login, after a previous scheduled refresh).
  useEffect(() => {
    if (!accessToken) {
      return
    }

    const payload = decodeJwtPayload<Record<string, unknown>>(accessToken)
    const exp = payload ? extractExpClaim(payload) : null
    if (exp === null) {
      return
    }

    const expiresAtMs = exp * 1000
    const delayMs = Math.max(expiresAtMs - Date.now() - PROACTIVE_REFRESH_BUFFER_MS, NO_DELAY_MS)

    const timeoutId = setTimeout(() => {
      void refreshSessionOnce().then((session) => {
        if (session) {
          setSession(session)
        } else {
          clearSession()
        }
      })
    }, delayMs)

    return () => {
      clearTimeout(timeoutId)
    }
  }, [accessToken, setSession, clearSession])

  // Reactive 401 handler - registered/unregistered exactly once, independent of any session
  // state, so the shared API client always has somewhere to ask for a refresh.
  useEffect(() => {
    setUnauthorizedHandler(async () => (await refreshSessionOnce())?.accessToken ?? null)
    return () => {
      setUnauthorizedHandler(null)
    }
  }, [])

  useEffect(() => {
    setApiErrorListener((appError) => {
      if (appError.code === PASSWORD_CHANGE_REQUIRED_CODE) {
        markPasswordChangeRequired()
      }
    })
    return () => {
      setApiErrorListener(null)
    }
  }, [markPasswordChangeRequired])

  return { isRestoringSession }
}
