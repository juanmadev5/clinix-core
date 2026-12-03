import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { Button, Field, FormActions, InlineAlert, Select, TextInput } from '../../../shared/ui'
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
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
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
export function CreateUserForm({ onCreated, onCancel }: CreateUserFormProps) {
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
    return <InlineAlert tone="info">{t('users.create.noCreatableRoles')}</InlineAlert>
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
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t('users.create.firstNameLabel')} error={errors.firstName?.message}>
          <TextInput type="text" autoComplete="given-name" {...register('firstName')} />
        </Field>
        <Field label={t('users.create.lastNameLabel')} error={errors.lastName?.message}>
          <TextInput type="text" autoComplete="family-name" {...register('lastName')} />
        </Field>
      </div>

      <Field label={t('users.create.emailLabel')} error={errors.email?.message}>
        <TextInput type="email" autoComplete="email" {...register('email')} />
      </Field>

      <Field label={t('users.create.passwordLabel')} error={errors.password?.message}>
        <TextInput type="password" autoComplete="new-password" {...register('password')} />
      </Field>

      <Field label={t('users.create.roleLabel')} error={errors.role?.message}>
        <Select defaultValue="" {...register('role')}>
          <option value="" disabled>
            {t('users.create.rolePlaceholder')}
          </option>
          <RoleSelectOptions roles={creatableRoles} />
        </Select>
      </Field>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button type="submit" variant="primary" isLoading={isCreating} loadingLabel={t('users.create.submitting')}>
          {t('users.create.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
