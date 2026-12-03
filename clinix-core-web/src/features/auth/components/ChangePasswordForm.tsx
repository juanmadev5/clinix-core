import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { RATE_LIMIT_EXCEEDED_CODE, VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { Button, Field, FormActions, InlineAlert } from '../../../shared/ui'
import { MINIMUM_PASSWORD_LENGTH } from '../authValidationRules'
import { useChangePassword } from '../hooks/useChangePassword'
import { INVALID_CREDENTIALS_CODE } from '../services/authErrorCodes'
import { createChangePasswordFormSchema } from './changePasswordFormSchema'
import type { ChangePasswordFormValues } from './changePasswordFormSchema'
import { PasswordInput } from './PasswordInput'
import { PasswordStrengthMeter } from './PasswordStrengthMeter'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface ChangePasswordFormProps {
  /** Called once the password was actually changed. */
  onChanged: () => void
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
}

/** A wrong current password belongs next to that field; every other failure is form-wide. */
function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error || error.code === INVALID_CREDENTIALS_CODE) {
    return null
  }
  if (error.code === RATE_LIMIT_EXCEEDED_CODE) {
    return t('auth.changePassword.errors.rateLimited')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('auth.changePassword.errors.validationFailed')
  }
  return t('auth.changePassword.errors.generic')
}

/**
 * Current password, new password (with a strength hint) and its confirmation - shared by the
 * forced change-password screen and the voluntary dialog in the user menu.
 */
export function ChangePasswordForm({ onChanged, onCancel }: ChangePasswordFormProps) {
  const { t } = useTranslation()
  const { changePassword, isChanging, changeError } = useChangePassword()
  const schema = useMemo(() => createChangePasswordFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmNewPassword: '' },
  })
  const newPassword = useWatch({ control, name: 'newPassword' })

  const onSubmit = async (values: ChangePasswordFormValues) => {
    const didChange = await changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword })
    if (didChange) {
      onChanged()
    }
  }

  let currentPasswordError = errors.currentPassword?.message
  if (!currentPasswordError && changeError?.code === INVALID_CREDENTIALS_CODE) {
    currentPasswordError = t('auth.changePassword.errors.currentPasswordIncorrect')
  }
  const topLevelErrorMessage = getTopLevelErrorMessage(changeError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field label={t('auth.changePassword.currentPasswordLabel')} error={currentPasswordError} isRequired>
        <PasswordInput autoComplete="current-password" {...register('currentPassword')} />
      </Field>

      <div className="flex flex-col gap-2">
        <Field
          label={t('auth.changePassword.newPasswordLabel')}
          hint={t('auth.changePassword.newPasswordHint', { min: MINIMUM_PASSWORD_LENGTH })}
          error={errors.newPassword?.message}
          isRequired
        >
          <PasswordInput autoComplete="new-password" {...register('newPassword')} />
        </Field>
        <PasswordStrengthMeter password={newPassword} />
      </div>

      <Field label={t('auth.changePassword.confirmPasswordLabel')} error={errors.confirmNewPassword?.message} isRequired>
        <PasswordInput autoComplete="new-password" {...register('confirmNewPassword')} />
      </Field>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button type="submit" variant="primary" isLoading={isChanging} loadingLabel={t('auth.changePassword.submitting')}>
          {t('auth.changePassword.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
