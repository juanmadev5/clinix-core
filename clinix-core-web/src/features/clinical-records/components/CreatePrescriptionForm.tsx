import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Field, FormActions, InlineAlert, TextInput } from '../../../shared/ui'
import { useCreatePrescription } from '../hooks/useCreatePrescription'
import type { Prescription } from '../types/clinicalRecords.types'
import { getClinicalRecordWriteErrorMessage } from './clinicalRecordErrorMessages'
import { createPrescriptionFormSchema } from './createPrescriptionFormSchema'
import type { CreatePrescriptionFormValues } from './createPrescriptionFormSchema'

interface CreatePrescriptionFormProps {
  patientId: string
  onCreated: (prescription: Prescription) => void
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
}

/**
 * Records one medication prescription for this patient - each record represents exactly one
 * medication, so prescribing several drugs means submitting this form several times. Append-only,
 * same reasoning as consultation notes. `appointmentId` is intentionally never collected here,
 * same reasoning as `CreateConsultationNoteForm`.
 */
export function CreatePrescriptionForm({ patientId, onCreated, onCancel }: CreatePrescriptionFormProps) {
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
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field label={t('clinicalRecords.prescriptions.create.medicationLabel')} error={errors.medication?.message}>
        <TextInput type="text" {...register('medication')} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t('clinicalRecords.prescriptions.create.dosageLabel')} error={errors.dosage?.message}>
          <TextInput type="text" {...register('dosage')} />
        </Field>
        <Field
          label={t('clinicalRecords.prescriptions.create.durationLabel')}
          error={errors.durationDescription?.message}
        >
          <TextInput type="text" {...register('durationDescription')} />
        </Field>
      </div>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button
          type="submit"
          variant="primary"
          isLoading={isCreating}
          loadingLabel={t('clinicalRecords.prescriptions.create.submitting')}
        >
          {t('clinicalRecords.prescriptions.create.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
