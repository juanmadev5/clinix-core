import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useCreateConsultationNote } from '../hooks/useCreateConsultationNote'
import type { ConsultationNote } from '../types/clinicalRecords.types'
import { getClinicalRecordWriteErrorMessage } from './clinicalRecordErrorMessages'
import { createConsultationNoteFormSchema } from './createConsultationNoteFormSchema'
import type { CreateConsultationNoteFormValues } from './createConsultationNoteFormSchema'

interface CreateConsultationNoteFormProps {
  patientId: string
  onCreated: (note: ConsultationNote) => void
}

/**
 * Records a free-text diagnosis/consultation note for this patient - append-only, there is no
 * edit/delete for this resource. `appointmentId` is intentionally never collected here; this
 * slice doesn't wire a note to a specific turno.
 */
export function CreateConsultationNoteForm({ patientId, onCreated }: CreateConsultationNoteFormProps) {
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
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1">
        <label htmlFor="consultationNoteContent" className="text-sm font-medium text-text">
          {t('clinicalRecords.consultationNotes.create.contentLabel')}
        </label>
        <textarea
          id="consultationNoteContent"
          rows={4}
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          {...register('content')}
        />
        {errors.content && (
          <p className="text-sm text-danger" role="alert">
            {errors.content.message}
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
        {isCreating ? t('clinicalRecords.consultationNotes.create.submitting') : t('clinicalRecords.consultationNotes.create.submit')}
      </button>
    </form>
  )
}
