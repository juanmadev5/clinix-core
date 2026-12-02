import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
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
}

/**
 * Adds a persistent allergy/history fact for this patient - unlike consultation notes/
 * prescriptions, never tied to a particular consultation. Not append-only at the resource level
 * (a wrong/resolved entry is later deactivated, see `MedicalBackgroundEntryListTable`), but this
 * form itself only ever creates.
 */
export function CreateMedicalBackgroundEntryForm({ patientId, onCreated }: CreateMedicalBackgroundEntryFormProps) {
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
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="medicalBackgroundType" className="text-sm font-medium text-text">
            {t('clinicalRecords.medicalBackground.create.typeLabel')}
          </label>
          <select
            id="medicalBackgroundType"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('type')}
          >
            {MEDICAL_BACKGROUND_ENTRY_TYPES.map((entryType) => (
              <option key={entryType} value={entryType}>
                {t(`clinicalRecords.medicalBackground.types.${entryType}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="medicalBackgroundDescription" className="text-sm font-medium text-text">
            {t('clinicalRecords.medicalBackground.create.descriptionLabel')}
          </label>
          <input
            id="medicalBackgroundDescription"
            type="text"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('description')}
          />
          {errors.description && (
            <p className="text-sm text-danger" role="alert">
              {errors.description.message}
            </p>
          )}
        </div>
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
        {isCreating ? t('clinicalRecords.medicalBackground.create.submitting') : t('clinicalRecords.medicalBackground.create.submit')}
      </button>
    </form>
  )
}
