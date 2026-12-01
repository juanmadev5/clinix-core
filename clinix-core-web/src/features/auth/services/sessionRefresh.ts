import { logger } from '../../../shared/lib/logger'
import { authService } from './index'
import type { AuthSession } from '../types/auth.types'

let inFlightRefresh: Promise<AuthSession | null> | null = null

/**
 * Single-flight guard around `AuthService.refresh()`. `clinix-core-server`'s refresh-token
 * rotation is one-shot: presenting the same refresh-token cookie twice (e.g. a proactive refresh
 * timer and a reactive 401 handler both firing at once, or two simultaneous API calls both
 * getting a 401) makes the backend treat the second attempt as a replay and revoke the entire
 * session, not just reject the duplicate call. Every caller that wants a refreshed session goes
 * through this one function, which shares a single in-flight call instead of letting concurrent
 * callers each start their own.
 *
 * Resolves to `null` rather than rethrowing on failure - an expired/invalid/already-used refresh
 * token is a normal "the session is over" outcome for every caller (the restore-on-mount check,
 * the proactive timer, the reactive 401 handler), not an exception any of them need to handle.
 */
export function refreshSessionOnce(): Promise<AuthSession | null> {
  if (inFlightRefresh) {
    return inFlightRefresh
  }

  inFlightRefresh = authService
    .refresh()
    .catch((error: unknown) => {
      logger.debug('Session refresh failed - treating the session as over.', error)
      return null
    })
    .finally(() => {
      inFlightRefresh = null
    })

  return inFlightRefresh
}
