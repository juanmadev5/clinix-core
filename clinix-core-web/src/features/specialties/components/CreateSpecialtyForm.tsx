import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { Button, Field, FormActions, InlineAlert, TextInput } from '../../../shared/ui'
import { RATE_LIMIT_EXCEEDED_CODE, VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useCreateSpecialty } from '../hooks/useCreateSpecialty'
import { SPECIALTY_CREATION_NOT_ALLOWED_CODE, SPECIALTY_NAME_ALREADY_REGISTERED_CODE } from '../services/specialtyErrorCodes'
import type { Specialty } from '../types/specialties.types'
import { createSpecialtyFormSchema } from './createSpecialtyFormSchema'
import type { CreateSpecialtyFormValues } from './createSpecialtyFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface CreateSpecialtyFormProps {
  onCreated: (specialty: Specialty) => void
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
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
export function CreateSpecialtyForm({ onCreated, onCancel }: CreateSpecialtyFormProps) {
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
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field label={t('specialties.create.nameLabel')} error={errors.name?.message}>
        <TextInput type="text" {...register('name')} />
      </Field>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button
          type="submit"
          variant="primary"
          isLoading={isCreating}
          loadingLabel={t('specialties.create.submitting')}
        >
          {t('specialties.create.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
