import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_PRESCRIPTION_FIELD_LENGTH } from '../clinicalRecordValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Record-prescription form validation - mirrors clinix-core-server's `CreatePrescriptionRequest`
 * validator exactly: a non-empty, non-whitespace-only `medication`/`dosage`/`duration_description`,
 * each up to 200 characters.
 */
export function createPrescriptionFormSchema(t: TranslateFunction) {
  return z.object({
    medication: z
      .string()
      .trim()
      .min(1, { message: t('clinicalRecords.prescriptions.create.errors.medicationRequired') })
      .max(MAXIMUM_PRESCRIPTION_FIELD_LENGTH, { message: t('clinicalRecords.prescriptions.create.errors.fieldTooLong') }),
    dosage: z
      .string()
      .trim()
      .min(1, { message: t('clinicalRecords.prescriptions.create.errors.dosageRequired') })
      .max(MAXIMUM_PRESCRIPTION_FIELD_LENGTH, { message: t('clinicalRecords.prescriptions.create.errors.fieldTooLong') }),
    durationDescription: z
      .string()
      .trim()
      .min(1, { message: t('clinicalRecords.prescriptions.create.errors.durationRequired') })
      .max(MAXIMUM_PRESCRIPTION_FIELD_LENGTH, { message: t('clinicalRecords.prescriptions.create.errors.fieldTooLong') }),
  })
}

export type CreatePrescriptionFormValues = z.infer<ReturnType<typeof createPrescriptionFormSchema>>
