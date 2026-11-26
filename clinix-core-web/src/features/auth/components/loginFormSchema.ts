import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_PASSWORD_LENGTH } from '../authValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Login form validation - mirrors clinix-core-server's LoginRequestValidator (NotEmpty +
 * EmailAddress for email, NotEmpty + MaximumLength(72) for password), so the client never
 * accepts something the server would reject anyway.
 */
export function createLoginFormSchema(t: TranslateFunction) {
  return z.object({
    email: z
      .string()
      .min(1, { message: t('auth.login.errors.emailRequired') })
      .email({ message: t('auth.login.errors.emailInvalid') }),
    password: z
      .string()
      .min(1, { message: t('auth.login.errors.passwordRequired') })
      .max(MAXIMUM_PASSWORD_LENGTH, { message: t('auth.login.errors.passwordTooLong') }),
  })
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginFormSchema>>
