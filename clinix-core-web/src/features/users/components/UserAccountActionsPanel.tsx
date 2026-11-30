import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { RATE_LIMIT_EXCEEDED_CODE } from '../../../shared/errors/errorCodes'
import { INVALID_CREDENTIALS_CODE } from '../../auth/services/authErrorCodes'
import { useUserAccountActions } from '../hooks/useUserAccountActions'
import {
  USER_ALREADY_ACTIVE_CODE,
  USER_ALREADY_DEACTIVATED_CODE,
  USER_NOT_FOUND_CODE,
  USER_PASSWORD_RESET_NOT_ALLOWED_CODE,
  USER_STATUS_CHANGE_NOT_ALLOWED_CODE,
} from '../services/userErrorCodes'
import { getRoleLabel } from '../roleLabels'
import type { PasswordResetResult, UserAccountStatus } from '../types/users.types'
import { AccountStatusIndicator } from './AccountStatusIndicator'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface UserAccountActionsPanelProps {
  account: UserAccountStatus
  lastPasswordReset: PasswordResetResult | null
  onStatusChanged: (status: UserAccountStatus) => void
  onPasswordReset: (result: PasswordResetResult) => void
}

function getActionErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === USER_STATUS_CHANGE_NOT_ALLOWED_CODE) {
    return t('users.manage.errors.statusChangeNotAllowed')
  }
  if (error.code === USER_PASSWORD_RESET_NOT_ALLOWED_CODE) {
    return t('users.manage.errors.passwordResetNotAllowed')
  }
  if (error.code === USER_NOT_FOUND_CODE) {
    return t('users.manage.errors.userNotFound')
  }
  if (error.code === USER_ALREADY_DEACTIVATED_CODE) {
    return t('users.manage.errors.alreadyDeactivated')
  }
  if (error.code === USER_ALREADY_ACTIVE_CODE) {
    return t('users.manage.errors.alreadyActive')
  }
  if (error.code === INVALID_CREDENTIALS_CODE) {
    return t('users.manage.errors.invalidStepUpPassword')
  }
  if (error.code === RATE_LIMIT_EXCEEDED_CODE) {
    return t('users.manage.errors.rateLimitExceeded')
  }
  return t('users.manage.errors.generic')
}

/**
 * Deactivate/reactivate/reset-password actions for one target account - renders only when the
 * signed-in user may actually act on it (per `useUserAccountActions.canManage`), and only asks
 * for the acting user's own current password (step-up re-authentication) when both the signed-in
 * user and the target are `admin` accounts, per clinix-core-server's `UserActionTargetResolver`.
 */
export function UserAccountActionsPanel({
  account,
  lastPasswordReset,
  onStatusChanged,
  onPasswordReset,
}: UserAccountActionsPanelProps) {
  const { t } = useTranslation()
  const { deactivate, reactivate, resetPassword, canManage, needsStepUpReauthentication, isSubmitting, actionError } =
    useUserAccountActions()
  const [stepUpPassword, setStepUpPassword] = useState('')

  if (!canManage(account)) {
    return <p className="text-text-muted">{t('users.manage.notAllowed')}</p>
  }

  const needsStepUp = needsStepUpReauthentication(account)
  const currentPassword = needsStepUp ? stepUpPassword : undefined

  const handleDeactivate = async () => {
    const updatedStatus = await deactivate(account, currentPassword)
    if (updatedStatus) {
      onStatusChanged(updatedStatus)
      setStepUpPassword('')
    }
  }

  const handleReactivate = async () => {
    const updatedStatus = await reactivate(account, currentPassword)
    if (updatedStatus) {
      onStatusChanged(updatedStatus)
      setStepUpPassword('')
    }
  }

  const handleResetPassword = async () => {
    const result = await resetPassword(account, currentPassword)
    if (result) {
      onPasswordReset(result)
      setStepUpPassword('')
    }
  }

  const actionErrorMessage = getActionErrorMessage(actionError, t)

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
      <dl className="grid gap-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-text-muted">{t('users.manage.nameLabel')}</dt>
          <dd className="text-text">
            {account.firstName} {account.lastName}
          </dd>
        </div>
        <div>
          <dt className="text-text-muted">{t('users.manage.emailLabel')}</dt>
          <dd className="text-text">{account.email}</dd>
        </div>
        <div>
          <dt className="text-text-muted">{t('users.manage.roleLabel')}</dt>
          <dd className="text-text">{getRoleLabel(t, account.role)}</dd>
        </div>
        <div>
          <dt className="text-text-muted">{t('users.manage.statusLabel')}</dt>
          <dd>
            <AccountStatusIndicator isActive={account.isActive} />
          </dd>
        </div>
      </dl>

      {needsStepUp && (
        <div className="flex flex-col gap-1 border-l-4 border-warning pl-4">
          <label htmlFor="stepUpPassword" className="text-sm font-medium text-text">
            {t('users.manage.stepUpPasswordLabel')}
          </label>
          <input
            id="stepUpPassword"
            type="password"
            autoComplete="current-password"
            value={stepUpPassword}
            onChange={(event) => setStepUpPassword(event.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          />
          <p className="text-sm text-warning">{t('users.manage.stepUpPasswordHint')}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {account.isActive ? (
          <button
            type="button"
            onClick={handleDeactivate}
            disabled={isSubmitting}
            className="rounded-md border border-danger px-3 py-1.5 text-sm font-medium text-danger transition-colors hover:bg-danger hover:text-on-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t('users.manage.deactivate')}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReactivate}
            disabled={isSubmitting}
            className="rounded-md border border-success px-3 py-1.5 text-sm font-medium text-success transition-colors hover:bg-success hover:text-on-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t('users.manage.reactivate')}
          </button>
        )}
        <button
          type="button"
          onClick={handleResetPassword}
          disabled={isSubmitting}
          className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t('users.manage.resetPassword')}
        </button>
      </div>

      {actionErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {actionErrorMessage}
        </p>
      )}

      {lastPasswordReset && lastPasswordReset.id === account.id && (
        <p className="text-sm text-success" role="status">
          {t('users.manage.passwordResetConfirmation')}
        </p>
      )}
    </div>
  )
}
