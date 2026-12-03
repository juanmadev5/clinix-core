import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { usersService } from '../services'
import { canActOnRole, requiresStepUpReauthentication } from '../userRoleHierarchy'
import type { PasswordResetResult, UserAccountStatus } from '../types/users.types'

interface UseUserAccountActionsResult {
  deactivate: (target: UserAccountStatus, currentPassword?: string) => Promise<UserAccountStatus | null>
  reactivate: (target: UserAccountStatus, currentPassword?: string) => Promise<UserAccountStatus | null>
  resetPassword: (target: UserAccountStatus, currentPassword?: string) => Promise<PasswordResetResult | null>
  /** Whether the signed-in user may act on `target` at all - the base role-pair hierarchy, plus
   * self-action never being allowed regardless of role. Purely a UI nicety (hides a button the
   * backend would reject anyway); the backend remains the real enforcement point either way. */
  canManage: (target: UserAccountStatus) => boolean
  /** Whether `target` requires the acting user's own current password in the request body -
   * true only for an `admin` acting on another `admin` account. */
  needsStepUpReauthentication: (target: UserAccountStatus) => boolean
  isSubmitting: boolean
  actionError: AppError | null
}

/**
 * Wraps the users feature's account-management calls (deactivate/reactivate/reset-password)
 * behind one hook, shared by every target account a `UserAccountActionsPanel` ever renders for.
 */
export function useUserAccountActions(): UseUserAccountActionsResult {
  const { user: actingUser, accessToken } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [actionError, setActionError] = useState<AppError | null>(null)

  const runAction = useCallback(
    async <TResult>(action: (token: string) => Promise<TResult>): Promise<TResult | null> => {
      if (!accessToken) {
        return null
      }
      setIsSubmitting(true)
      setActionError(null)
      try {
        return await action(accessToken)
      } catch (error) {
        setActionError(toAppError(error))
        return null
      } finally {
        setIsSubmitting(false)
      }
    },
    [accessToken],
  )

  const deactivate = useCallback(
    (target: UserAccountStatus, currentPassword?: string) =>
      runAction((token) => usersService.deactivateUser(target.id, token, currentPassword)),
    [runAction],
  )

  const reactivate = useCallback(
    (target: UserAccountStatus, currentPassword?: string) =>
      runAction((token) => usersService.reactivateUser(target.id, token, currentPassword)),
    [runAction],
  )

  const resetPassword = useCallback(
    (target: UserAccountStatus, currentPassword?: string) =>
      runAction((token) => usersService.resetPassword(target.id, token, currentPassword)),
    [runAction],
  )

  const canManage = useCallback(
    (target: UserAccountStatus) =>
      actingUser !== null &&
      actingUser.email !== target.email &&
      canActOnRole(actingUser.role, target.role),
    [actingUser],
  )

  const needsStepUpReauthentication = useCallback(
    (target: UserAccountStatus) => actingUser !== null && requiresStepUpReauthentication(actingUser.role, target.role),
    [actingUser],
  )

  return { deactivate, reactivate, resetPassword, canManage, needsStepUpReauthentication, isSubmitting, actionError }
}
