import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Field, FormActions, InlineAlert, Textarea } from '../../../shared/ui'
import { useCreateConsultationNote } from '../hooks/useCreateConsultationNote'
import type { ConsultationNote } from '../types/clinicalRecords.types'
import { getClinicalRecordWriteErrorMessage } from './clinicalRecordErrorMessages'
import { createConsultationNoteFormSchema } from './createConsultationNoteFormSchema'
import type { CreateConsultationNoteFormValues } from './createConsultationNoteFormSchema'

interface CreateConsultationNoteFormProps {
  patientId: string
  onCreated: (note: ConsultationNote) => void
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
}

/**
 * Records a free-text diagnosis/consultation note for this patient - append-only, there is no
 * edit/delete for this resource. `appointmentId` is intentionally never collected here; this
 * slice doesn't wire a note to a specific turno.
 */
export function CreateConsultationNoteForm({ patientId, onCreated, onCancel }: CreateConsultationNoteFormProps) {
  const { t } = useTranslation()
  const { createNote, isCreating, createError } = useCreateConsultationNote(patientId)
  const schema = useMemo(() => createConsultationNoteFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateConsultationNoteFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { content: '' },
  })

  const onSubmit = async (values: CreateConsultationNoteFormValues) => {
    const createdNote = await createNote(values)
    if (createdNote) {
      reset()
      onCreated(createdNote)
    }
  }

  const topLevelErrorMessage = getClinicalRecordWriteErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field label={t('clinicalRecords.consultationNotes.create.contentLabel')} error={errors.content?.message}>
        <Textarea rows={8} {...register('content')} />
      </Field>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button
          type="submit"
          variant="primary"
          isLoading={isCreating}
          loadingLabel={t('clinicalRecords.consultationNotes.create.submitting')}
        >
          {t('clinicalRecords.consultationNotes.create.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
