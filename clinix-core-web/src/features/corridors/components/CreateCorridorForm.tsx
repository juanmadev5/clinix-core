import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { Button, Field, FormActions, InlineAlert, TextInput } from '../../../shared/ui'
import { useCreateCorridor } from '../hooks/useCreateCorridor'
import type { Corridor } from '../types/corridors.types'
import { createCorridorFormSchema } from './createCorridorFormSchema'
import type { CreateCorridorFormValues } from './createCorridorFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface CreateCorridorFormProps {
  onCreated: (corridor: Corridor) => void
  onCancel: () => void
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('corridors.create.errors.validationFailed')
  }
  return t('corridors.create.errors.generic')
}

/** Registers a new corridor - just its name. */
export function CreateCorridorForm({ onCreated, onCancel }: CreateCorridorFormProps) {
  const { t } = useTranslation()
  const { createCorridor, isCreating, createError } = useCreateCorridor()
  const schema = useMemo(() => createCorridorFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateCorridorFormValues>({ resolver: zodResolver(schema), defaultValues: { name: '' } })

  const onSubmit = async (values: CreateCorridorFormValues) => {
    const createdCorridor = await createCorridor(values)
    if (createdCorridor) {
      onCreated(createdCorridor)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field label={t('corridors.create.nameLabel')} hint={t('corridors.create.nameHint')} error={errors.name?.message} isRequired>
        <TextInput type="text" autoComplete="off" {...register('name')} />
      </Field>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" variant="primary" isLoading={isCreating} loadingLabel={t('corridors.create.submitting')}>
          {t('corridors.create.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
