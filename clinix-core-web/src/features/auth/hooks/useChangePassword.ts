import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { logger } from '../../../shared/lib/logger'
import { authService } from '../services'
import type { ChangePasswordInput } from '../types/auth.types'
import { useAuthStore } from './authStore'

interface UseChangePasswordResult {
  /** Resolves `true` once the password was changed, `false` if the server rejected it (the reason
   * is then in `changeError`). */
  changePassword: (input: ChangePasswordInput) => Promise<boolean>
  isChanging: boolean
  changeError: AppError | null
}

/**
 * Changes the signed-in account's own password - used by both the forced change-password screen
 * and the voluntary dialog in the user menu.
 *
 * A successful change makes clinix-core-server revoke every refresh session of the account,
 * including this tab's own, so the session would otherwise silently end at the access token's
 * next renewal. To keep the user signed in, the hook immediately signs in again with the new
 * password, which issues a fresh refresh cookie and a session no longer flagged for a pending
 * change. If that re-login fails for any reason, the password change itself still succeeded, so
 * the pending-change flag is cleared anyway and the user simply signs in again when this access
 * token expires.
 */
export function useChangePassword(): UseChangePasswordResult {
  const accessToken = useAuthStore((state) => state.accessToken)
  const user = useAuthStore((state) => state.user)
  const setSession = useAuthStore((state) => state.setSession)
  const markPasswordChanged = useAuthStore((state) => state.markPasswordChanged)
  const [isChanging, setIsChanging] = useState(false)
  const [changeError, setChangeError] = useState<AppError | null>(null)

  const changePassword = useCallback(
    async (input: ChangePasswordInput): Promise<boolean> => {
      if (!accessToken || !user) {
        return false
      }
      setIsChanging(true)
      setChangeError(null)
      try {
        await authService.changePassword(input, accessToken)
      } catch (error) {
        setChangeError(toAppError(error))
        setIsChanging(false)
        return false
      }

      try {
        const renewedSession = await authService.login({ email: user.email, password: input.newPassword })
        setSession(renewedSession)
      } catch (error) {
        logger.warn('Re-login after a password change failed; keeping the current access token', error)
        markPasswordChanged()
      } finally {
        setIsChanging(false)
      }
      return true
    },
    [accessToken, user, setSession, markPasswordChanged],
  )

  return { changePassword, isChanging, changeError }
}
