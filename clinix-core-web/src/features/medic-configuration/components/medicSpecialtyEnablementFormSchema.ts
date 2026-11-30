import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import {
  MAXIMUM_CONSULTATION_DURATION_MINUTES,
  MINIMUM_CONSULTATION_DURATION_MINUTES,
} from '../medicConfigurationValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Médico specialty-enablement form validation - one row per institution specialty, `enabled`
 * toggling whether the médico has it on at all. Mirrors clinix-core-server's
 * `PUT /api/v1/medics/{medic_id}/specialties` validator exactly: `durationMinutes` is only
 * validated for a row the médico actually has enabled, and must be an integer between 5 and 240
 * minutes inclusive. An empty/all-disabled set is valid and disables every specialty for that
 * médico, matching the backend's own documented behavior.
 */
export function medicSpecialtyEnablementFormSchema(t: TranslateFunction) {
  return z
    .object({
      rows: z.array(
        z.object({
          specialtyId: z.string(),
          specialtyName: z.string(),
          enabled: z.boolean(),
          durationMinutes: z.string(),
        }),
      ),
    })
    .superRefine((values, ctx) => {
      values.rows.forEach((row, index) => {
        if (!row.enabled) {
          return
        }
        const parsedDuration = Number(row.durationMinutes)
        const isValidDuration =
          Number.isInteger(parsedDuration) &&
          parsedDuration >= MINIMUM_CONSULTATION_DURATION_MINUTES &&
          parsedDuration <= MAXIMUM_CONSULTATION_DURATION_MINUTES
        if (!isValidDuration) {
          ctx.addIssue({
            code: 'custom',
            message: t('medicConfiguration.specialties.errors.durationOutOfRange', {
              min: MINIMUM_CONSULTATION_DURATION_MINUTES,
              max: MAXIMUM_CONSULTATION_DURATION_MINUTES,
            }),
            path: ['rows', index, 'durationMinutes'],
          })
        }
      })
    })
}

export type MedicSpecialtyEnablementFormValues = z.infer<ReturnType<typeof medicSpecialtyEnablementFormSchema>>
