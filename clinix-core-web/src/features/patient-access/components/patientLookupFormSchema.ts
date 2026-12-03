import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_DOCUMENT_ID_LENGTH } from '../../patients/patientsValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/** Mirrors `PatientLookupRequestValidator`: a non-empty document id of at most 50 characters after
 * trimming. */
export function patientLookupFormSchema(t: TranslateFunction) {
  return z.object({
    documentId: z
      .string()
      .trim()
      .min(1, { message: t('patientAccess.lookup.errors.documentIdRequired') })
      .max(MAXIMUM_DOCUMENT_ID_LENGTH, {
        message: t('patientAccess.lookup.errors.documentIdTooLong', { max: MAXIMUM_DOCUMENT_ID_LENGTH }),
      }),
  })
}

export type PatientLookupFormValues = z.infer<ReturnType<typeof patientLookupFormSchema>>
