import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useCreatePrescription } from '../hooks/useCreatePrescription'
import type { Prescription } from '../types/clinicalRecords.types'
import { getClinicalRecordWriteErrorMessage } from './clinicalRecordErrorMessages'
import { createPrescriptionFormSchema } from './createPrescriptionFormSchema'
import type { CreatePrescriptionFormValues } from './createPrescriptionFormSchema'

interface CreatePrescriptionFormProps {
  patientId: string
  onCreated: (prescription: Prescription) => void
}

/**
 * Records one medication prescription for this patient - each record represents exactly one
 * medication, so prescribing several drugs means submitting this form several times. Append-only,
 * same reasoning as consultation notes. `appointmentId` is intentionally never collected here,
 * same reasoning as `CreateConsultationNoteForm`.
 */
export function CreatePrescriptionForm({ patientId, onCreated }: CreatePrescriptionFormProps) {
  const { t } = useTranslation()
  const { createPrescription, isCreating, createError } = useCreatePrescription(patientId)
  const schema = useMemo(() => createPrescriptionFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePrescriptionFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { medication: '', dosage: '', durationDescription: '' },
  })

  const onSubmit = async (values: CreatePrescriptionFormValues) => {
    const createdPrescription = await createPrescription(values)
    if (createdPrescription) {
      reset()
      onCreated(createdPrescription)
    }
  }

  const topLevelErrorMessage = getClinicalRecordWriteErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="prescriptionMedication" className="text-sm font-medium text-text">
            {t('clinicalRecords.prescriptions.create.medicationLabel')}
          </label>
          <input
            id="prescriptionMedication"
            type="text"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('medication')}
          />
          {errors.medication && (
            <p className="text-sm text-danger" role="alert">
              {errors.medication.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="prescriptionDosage" className="text-sm font-medium text-text">
            {t('clinicalRecords.prescriptions.create.dosageLabel')}
          </label>
          <input
            id="prescriptionDosage"
            type="text"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('dosage')}
          />
          {errors.dosage && (
            <p className="text-sm text-danger" role="alert">
              {errors.dosage.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="prescriptionDuration" className="text-sm font-medium text-text">
            {t('clinicalRecords.prescriptions.create.durationLabel')}
          </label>
          <input
            id="prescriptionDuration"
            type="text"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('durationDescription')}
          />
          {errors.durationDescription && (
            <p className="text-sm text-danger" role="alert">
              {errors.durationDescription.message}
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
        {isCreating ? t('clinicalRecords.prescriptions.create.submitting') : t('clinicalRecords.prescriptions.create.submit')}
      </button>
    </form>
  )
}
