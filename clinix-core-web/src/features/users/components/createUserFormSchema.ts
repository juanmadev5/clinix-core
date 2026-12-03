import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import type { Role } from '../../auth/types/auth.types'
import { MAXIMUM_NAME_LENGTH, MAXIMUM_PASSWORD_LENGTH, MINIMUM_PASSWORD_LENGTH } from '../usersValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Create-account form validation - mirrors clinix-core-server's `CreateUserRequestValidator`
 * (non-empty first/last name up to 100 characters, a valid email, a password between 8 and 72
 * characters) plus this form's own extra rule: `role` must be one of the roles the signed-in
 * user is actually allowed to create (`creatableRoles`), so the dropdown can never submit a role
 * the backend would reject with `USER_CREATION_NOT_ALLOWED` anyway.
 */
export function createUserFormSchema(t: TranslateFunction, creatableRoles: readonly Role[]) {
  return z.object({
    firstName: z
      .string()
      .trim()
      .min(1, { message: t('users.create.errors.firstNameRequired') })
      .max(MAXIMUM_NAME_LENGTH, { message: t('users.create.errors.nameTooLong') }),
    lastName: z
      .string()
      .trim()
      .min(1, { message: t('users.create.errors.lastNameRequired') })
      .max(MAXIMUM_NAME_LENGTH, { message: t('users.create.errors.nameTooLong') }),
    email: z
      .string()
      .min(1, { message: t('users.create.errors.emailRequired') })
      .email({ message: t('users.create.errors.emailInvalid') }),
    password: z
      .string()
      .min(MINIMUM_PASSWORD_LENGTH, { message: t('users.create.errors.passwordTooShort') })
      .max(MAXIMUM_PASSWORD_LENGTH, { message: t('users.create.errors.passwordTooLong') }),
    role: z.enum(creatableRoles as [Role, ...Role[]], {
      message: t('users.create.errors.roleRequired'),
    }),
  })
}

export type CreateUserFormValues = z.infer<ReturnType<typeof createUserFormSchema>>
