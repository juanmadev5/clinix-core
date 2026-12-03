import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Field, FormActions, InlineAlert, Select, TextInput } from '../../../shared/ui'
import { useCreateMedicalBackgroundEntry } from '../hooks/useCreateMedicalBackgroundEntry'
import type { MedicalBackgroundEntry } from '../types/clinicalRecords.types'
import { getClinicalRecordWriteErrorMessage } from './clinicalRecordErrorMessages'
import {
  createMedicalBackgroundEntryFormSchema,
  MEDICAL_BACKGROUND_ENTRY_TYPES,
} from './createMedicalBackgroundEntryFormSchema'
import type { CreateMedicalBackgroundEntryFormValues } from './createMedicalBackgroundEntryFormSchema'

interface CreateMedicalBackgroundEntryFormProps {
  patientId: string
  onCreated: (entry: MedicalBackgroundEntry) => void
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
}

/**
 * Adds a persistent allergy/history fact for this patient - unlike consultation notes/
 * prescriptions, never tied to a particular consultation. Not append-only at the resource level
 * (a wrong/resolved entry is later deactivated, see `MedicalBackgroundEntryListTable`), but this
 * form itself only ever creates.
 */
export function CreateMedicalBackgroundEntryForm({ patientId, onCreated, onCancel }: CreateMedicalBackgroundEntryFormProps) {
  const { t } = useTranslation()
  const { createEntry, isCreating, createError } = useCreateMedicalBackgroundEntry(patientId)
  const schema = useMemo(() => createMedicalBackgroundEntryFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateMedicalBackgroundEntryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'allergy', description: '' },
  })

  const onSubmit = async (values: CreateMedicalBackgroundEntryFormValues) => {
    const createdEntry = await createEntry(values)
    if (createdEntry) {
      reset()
      onCreated(createdEntry)
    }
  }

  const topLevelErrorMessage = getClinicalRecordWriteErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field label={t('clinicalRecords.medicalBackground.create.typeLabel')} className="sm:max-w-xs">
        <Select {...register('type')}>
          {MEDICAL_BACKGROUND_ENTRY_TYPES.map((entryType) => (
            <option key={entryType} value={entryType}>
              {t(`clinicalRecords.medicalBackground.types.${entryType}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label={t('clinicalRecords.medicalBackground.create.descriptionLabel')}
        error={errors.description?.message}
      >
        <TextInput type="text" {...register('description')} />
      </Field>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button
          type="submit"
          variant="primary"
          isLoading={isCreating}
          loadingLabel={t('clinicalRecords.medicalBackground.create.submitting')}
        >
          {t('clinicalRecords.medicalBackground.create.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
