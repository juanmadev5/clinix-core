import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_CONSULTATION_NOTE_CONTENT_LENGTH } from '../clinicalRecordValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Record-consultation-note form validation - mirrors clinix-core-server's
 * `CreateConsultationNoteRequest` validator exactly: a non-empty, non-whitespace-only `content`
 * up to 10000 characters.
 */
export function createConsultationNoteFormSchema(t: TranslateFunction) {
  return z.object({
    content: z
      .string()
      .trim()
      .min(1, { message: t('clinicalRecords.consultationNotes.create.errors.contentRequired') })
      .max(MAXIMUM_CONSULTATION_NOTE_CONTENT_LENGTH, {
        message: t('clinicalRecords.consultationNotes.create.errors.contentTooLong'),
      }),
  })
}

export type CreateConsultationNoteFormValues = z.infer<ReturnType<typeof createConsultationNoteFormSchema>>
