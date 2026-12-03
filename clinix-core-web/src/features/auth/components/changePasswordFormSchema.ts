import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_PASSWORD_LENGTH, MINIMUM_PASSWORD_LENGTH } from '../authValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Change-password form validation - mirrors clinix-core-server's `ChangePasswordRequestValidator`
 * (new password 8-72 characters and different from the current one), plus the client-only
 * "type it twice" confirmation that never reaches the server.
 */
export function createChangePasswordFormSchema(t: TranslateFunction) {
  return z
    .object({
      currentPassword: z
        .string()
        .min(1, { message: t('auth.changePassword.errors.currentPasswordRequired') })
        .max(MAXIMUM_PASSWORD_LENGTH, { message: t('auth.changePassword.errors.passwordTooLong', { max: MAXIMUM_PASSWORD_LENGTH }) }),
      newPassword: z
        .string()
        .min(MINIMUM_PASSWORD_LENGTH, {
          message: t('auth.changePassword.errors.newPasswordTooShort', { min: MINIMUM_PASSWORD_LENGTH }),
        })
        .max(MAXIMUM_PASSWORD_LENGTH, { message: t('auth.changePassword.errors.passwordTooLong', { max: MAXIMUM_PASSWORD_LENGTH }) }),
      confirmNewPassword: z.string().min(1, { message: t('auth.changePassword.errors.confirmRequired') }),
    })
    .refine((values) => values.newPassword !== values.currentPassword, {
      path: ['newPassword'],
      message: t('auth.changePassword.errors.sameAsCurrent'),
    })
    .refine((values) => values.confirmNewPassword === values.newPassword, {
      path: ['confirmNewPassword'],
      message: t('auth.changePassword.errors.confirmMismatch'),
    })
}

export type ChangePasswordFormValues = z.infer<ReturnType<typeof createChangePasswordFormSchema>>
