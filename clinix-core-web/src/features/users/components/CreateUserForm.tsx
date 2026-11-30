import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { RATE_LIMIT_EXCEEDED_CODE, VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useCreateUser } from '../hooks/useCreateUser'
import { EMAIL_ALREADY_REGISTERED_CODE, USER_CREATION_NOT_ALLOWED_CODE } from '../services/userErrorCodes'
import { getCreatableRoles } from '../userRoleHierarchy'
import type { UserAccount } from '../types/users.types'
import { createUserFormSchema } from './createUserFormSchema'
import type { CreateUserFormValues } from './createUserFormSchema'
import { RoleSelectOptions } from './RoleSelectOptions'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface CreateUserFormProps {
  onCreated: (account: UserAccount) => void
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === USER_CREATION_NOT_ALLOWED_CODE) {
    return t('users.create.errors.notAllowed')
  }
  if (error.code === EMAIL_ALREADY_REGISTERED_CODE) {
    return t('users.create.errors.emailAlreadyRegistered')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('users.create.errors.validationFailed')
  }
  if (error.code === RATE_LIMIT_EXCEEDED_CODE) {
    return t('users.create.errors.rateLimitExceeded')
  }
  return t('users.create.errors.generic')
}

/**
 * The account-creation form behind the users-management screen - offers only the roles the
 * signed-in user is actually allowed to create (per `userRoleHierarchy.ts`), since the backend
 * would reject any other role with `USER_CREATION_NOT_ALLOWED` anyway.
 */
export function CreateUserForm({ onCreated }: CreateUserFormProps) {
  const { t } = useTranslation()
  const { user: actingUser } = useAuth()
  const { createUser, isCreating, createError } = useCreateUser()

  const creatableRoles = useMemo(() => (actingUser ? getCreatableRoles(actingUser.role) : []), [actingUser])
  const schema = useMemo(() => createUserFormSchema(t, creatableRoles), [t, creatableRoles])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateUserFormValues>({ resolver: zodResolver(schema) })

  if (!actingUser || creatableRoles.length === 0) {
    return <p className="text-text-muted">{t('users.create.noCreatableRoles')}</p>
  }

  const onSubmit = async (values: CreateUserFormValues) => {
    const createdAccount = await createUser(values)
    if (createdAccount) {
      reset()
      onCreated(createdAccount)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="firstName" className="text-sm font-medium text-text">
            {t('users.create.firstNameLabel')}
          </label>
          <input
            id="firstName"
            type="text"
            autoComplete="given-name"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('firstName')}
          />
          {errors.firstName && (
            <p className="text-sm text-danger" role="alert">
              {errors.firstName.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="lastName" className="text-sm font-medium text-text">
            {t('users.create.lastNameLabel')}
          </label>
          <input
            id="lastName"
            type="text"
            autoComplete="family-name"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('lastName')}
          />
          {errors.lastName && (
            <p className="text-sm text-danger" role="alert">
              {errors.lastName.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium text-text">
          {t('users.create.emailLabel')}
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          {...register('email')}
        />
        {errors.email && (
          <p className="text-sm text-danger" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium text-text">
          {t('users.create.passwordLabel')}
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          {...register('password')}
        />
        {errors.password && (
          <p className="text-sm text-danger" role="alert">
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="role" className="text-sm font-medium text-text">
          {t('users.create.roleLabel')}
        </label>
        <select
          id="role"
          defaultValue=""
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          {...register('role')}
        >
          <option value="" disabled>
            {t('users.create.rolePlaceholder')}
          </option>
          <RoleSelectOptions roles={creatableRoles} />
        </select>
        {errors.role && (
          <p className="text-sm text-danger" role="alert">
            {errors.role.message}
          </p>
        )}
      </div>

      {topLevelErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {topLevelErrorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isCreating}
        className="rounded-md bg-primary px-4 py-2 font-medium text-on-accent transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isCreating ? t('users.create.submitting') : t('users.create.submit')}
      </button>
    </form>
  )
}
