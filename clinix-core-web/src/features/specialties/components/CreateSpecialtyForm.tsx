import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { RATE_LIMIT_EXCEEDED_CODE, VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useCreateSpecialty } from '../hooks/useCreateSpecialty'
import { SPECIALTY_CREATION_NOT_ALLOWED_CODE, SPECIALTY_NAME_ALREADY_REGISTERED_CODE } from '../services/specialtyErrorCodes'
import type { Specialty } from '../types/specialties.types'
import { createSpecialtyFormSchema } from './createSpecialtyFormSchema'
import type { CreateSpecialtyFormValues } from './createSpecialtyFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface CreateSpecialtyFormProps {
  onCreated: (specialty: Specialty) => void
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === SPECIALTY_CREATION_NOT_ALLOWED_CODE) {
    return t('specialties.create.errors.notAllowed')
  }
  if (error.code === SPECIALTY_NAME_ALREADY_REGISTERED_CODE) {
    return t('specialties.create.errors.nameAlreadyRegistered')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('specialties.create.errors.validationFailed')
  }
  if (error.code === RATE_LIMIT_EXCEEDED_CODE) {
    return t('specialties.create.errors.rateLimitExceeded')
  }
  return t('specialties.create.errors.generic')
}

/**
 * The specialty-creation form - rendered only for a signed-in `admin`/`medic` (see
 * `specialtyAccessRules.ts`'s `canCreateSpecialty`); a `medic` acting outside independent mode
 * still gets a clear, localized `SPECIALTY_CREATION_NOT_ALLOWED` message back from the server,
 * since that specific rule can't be pre-checked client-side.
 */
export function CreateSpecialtyForm({ onCreated }: CreateSpecialtyFormProps) {
  const { t } = useTranslation()
  const { createSpecialty, isCreating, createError } = useCreateSpecialty()
  const schema = useMemo(() => createSpecialtyFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateSpecialtyFormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: CreateSpecialtyFormValues) => {
    const createdSpecialty = await createSpecialty(values)
    if (createdSpecialty) {
      reset()
      onCreated(createdSpecialty)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1">
        <label htmlFor="specialtyName" className="text-sm font-medium text-text">
          {t('specialties.create.nameLabel')}
        </label>
        <input
          id="specialtyName"
          type="text"
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          {...register('name')}
        />
        {errors.name && (
          <p className="text-sm text-danger" role="alert">
            {errors.name.message}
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
        className="self-start rounded-md bg-primary px-4 py-2 font-medium text-on-accent transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isCreating ? t('specialties.create.submitting') : t('specialties.create.submit')}
      </button>
    </form>
  )
}
