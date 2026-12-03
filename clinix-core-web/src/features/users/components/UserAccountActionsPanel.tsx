import { useState } from 'react'
import { Ban, KeyRound, RotateCcw, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { RATE_LIMIT_EXCEEDED_CODE } from '../../../shared/errors/errorCodes'
import { Button, ConfirmDialog, Field, InlineAlert, TextInput } from '../../../shared/ui'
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

type PendingConfirmation = 'deactivate' | 'resetPassword'

type LastCompletedAction = 'deactivated' | 'reactivated' | 'passwordReset'

const COMPLETED_ACTION_MESSAGE_KEYS: Record<LastCompletedAction, string> = {
  deactivated: 'users.manage.deactivatedConfirmation',
  reactivated: 'users.manage.reactivatedConfirmation',
  passwordReset: 'users.manage.passwordResetConfirmation',
}

/**
 * Deactivate/reactivate/reset-password actions for one target account - renders only when the
 * signed-in user may actually act on it (per `useUserAccountActions.canManage`), and only asks
 * for the acting user's own current password (step-up re-authentication) when both the signed-in
 * user and the target are `admin` accounts, per clinix-core-server's `UserActionTargetResolver`.
 * Deactivating and resetting the password each go through a confirmation dialog first; the outcome
 * is confirmed inline here rather than as a toast, since this panel stays open over the page.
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
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null)
  const [lastCompletedAction, setLastCompletedAction] = useState<LastCompletedAction | null>(null)

  if (!canManage(account)) {
    return <InlineAlert tone="info">{t('users.manage.notAllowed')}</InlineAlert>
  }

  const needsStepUp = needsStepUpReauthentication(account)
  const currentPassword = needsStepUp ? stepUpPassword : undefined
  const fullName = `${account.firstName} ${account.lastName}`

  const handleStatusUpdate = (updatedStatus: UserAccountStatus | null, completedAction: LastCompletedAction) => {
    if (!updatedStatus) {
      return
    }
    onStatusChanged(updatedStatus)
    setStepUpPassword('')
    setLastCompletedAction(completedAction)
  }

  const handleConfirmDeactivate = async () => {
    const updatedStatus = await deactivate(account, currentPassword)
    setPendingConfirmation(null)
    handleStatusUpdate(updatedStatus, 'deactivated')
  }

  const handleReactivate = async () => {
    const updatedStatus = await reactivate(account, currentPassword)
    handleStatusUpdate(updatedStatus, 'reactivated')
  }

  const handleConfirmResetPassword = async () => {
    const result = await resetPassword(account, currentPassword)
    setPendingConfirmation(null)
    if (result) {
      onPasswordReset(result)
      setStepUpPassword('')
      setLastCompletedAction('passwordReset')
    }
  }

  const actionErrorMessage = getActionErrorMessage(actionError, t)
  const isPasswordResetConfirmed = lastPasswordReset !== null && lastPasswordReset.id === account.id
  let completedActionMessage: string | null = null
  if (lastCompletedAction && (lastCompletedAction !== 'passwordReset' || isPasswordResetConfirmed)) {
    completedActionMessage = t(COMPLETED_ACTION_MESSAGE_KEYS[lastCompletedAction])
  }

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid gap-4 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-0.5">
          <dt className="text-text-muted">{t('users.manage.nameLabel')}</dt>
          <dd className="font-medium text-text">{fullName}</dd>
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-text-muted">{t('users.manage.emailLabel')}</dt>
          <dd className="truncate text-text">{account.email}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-text-muted">{t('users.manage.roleLabel')}</dt>
          <dd className="text-text">{getRoleLabel(t, account.role)}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-text-muted">{t('users.manage.statusLabel')}</dt>
          <dd>
            <AccountStatusIndicator isActive={account.isActive} />
          </dd>
        </div>
      </dl>

      {needsStepUp && (
        <div className="flex flex-col gap-3 border-l-4 border-warning bg-warning-subtle py-3 pr-3 pl-4">
          <p className="flex items-start gap-2 text-sm text-text">
            <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
            {t('users.manage.stepUpPasswordHint')}
          </p>
          <Field label={t('users.manage.stepUpPasswordLabel')}>
            <TextInput
              type="password"
              autoComplete="current-password"
              value={stepUpPassword}
              onChange={(event) => setStepUpPassword(event.target.value)}
            />
          </Field>
        </div>
      )}

      <div className="flex flex-col gap-2 *:w-full sm:flex-row sm:flex-wrap sm:*:w-auto">
        {account.isActive && (
          <Button variant="danger" icon={Ban} onClick={() => setPendingConfirmation('deactivate')} disabled={isSubmitting}>
            {t('users.manage.deactivate')}
          </Button>
        )}
        {!account.isActive && (
          <Button
            variant="primary"
            icon={RotateCcw}
            onClick={handleReactivate}
            isLoading={isSubmitting}
            loadingLabel={t('users.manage.submitting')}
          >
            {t('users.manage.reactivate')}
          </Button>
        )}
        <Button icon={KeyRound} onClick={() => setPendingConfirmation('resetPassword')} disabled={isSubmitting}>
          {t('users.manage.resetPassword')}
        </Button>
      </div>

      {actionErrorMessage && <InlineAlert>{actionErrorMessage}</InlineAlert>}
      {completedActionMessage && <InlineAlert tone="success">{completedActionMessage}</InlineAlert>}

      <ConfirmDialog
        isOpen={pendingConfirmation === 'deactivate'}
        onClose={() => setPendingConfirmation(null)}
        onConfirm={handleConfirmDeactivate}
        title={t('users.manage.deactivateConfirm.title')}
        description={t('users.manage.deactivateConfirm.description', { name: fullName })}
        confirmLabel={t('users.manage.deactivate')}
        isConfirming={isSubmitting}
        confirmingLabel={t('users.manage.submitting')}
      />
      <ConfirmDialog
        isOpen={pendingConfirmation === 'resetPassword'}
        onClose={() => setPendingConfirmation(null)}
        onConfirm={handleConfirmResetPassword}
        title={t('users.manage.resetPasswordConfirm.title')}
        description={t('users.manage.resetPasswordConfirm.description', { name: fullName })}
        confirmLabel={t('users.manage.resetPassword')}
        isConfirming={isSubmitting}
        confirmingLabel={t('users.manage.submitting')}
      />
    </div>
  )
}
