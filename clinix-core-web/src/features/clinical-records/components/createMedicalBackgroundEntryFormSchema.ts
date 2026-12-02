import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_MEDICAL_BACKGROUND_DESCRIPTION_LENGTH } from '../clinicalRecordValidationRules'
import type { MedicalBackgroundEntryType } from '../types/clinicalRecords.types'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/** The closed set of entry types the backend accepts - drives both this schema's enum and the
 * form's own `<option>`s, so the two can never disagree. `satisfies` keeps it checked against the
 * generated wire type. */
export const MEDICAL_BACKGROUND_ENTRY_TYPES = ['allergy', 'history'] as const satisfies readonly MedicalBackgroundEntryType[]

/**
 * Add-allergy/antecedente form validation - mirrors clinix-core-server's
 * `CreatePatientMedicalBackgroundEntryRequest` validator exactly: `type` must be one of the
 * closed `allergy`/`history` set, and `description` must be non-empty/non-whitespace-only, up to
 * 500 characters.
 */
export function createMedicalBackgroundEntryFormSchema(t: TranslateFunction) {
  return z.object({
    type: z.enum(MEDICAL_BACKGROUND_ENTRY_TYPES),
    description: z
      .string()
      .trim()
      .min(1, { message: t('clinicalRecords.medicalBackground.create.errors.descriptionRequired') })
      .max(MAXIMUM_MEDICAL_BACKGROUND_DESCRIPTION_LENGTH, {
        message: t('clinicalRecords.medicalBackground.create.errors.descriptionTooLong'),
      }),
  })
}

export type CreateMedicalBackgroundEntryFormValues = z.infer<
  ReturnType<typeof createMedicalBackgroundEntryFormSchema>
>
