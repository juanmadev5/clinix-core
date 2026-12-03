import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_SPECIALTY_NAME_LENGTH } from '../specialtiesValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Create-specialty form validation - mirrors clinix-core-server's specialty-name validator
 * exactly (non-empty name, up to 100 characters).
 */
export function createSpecialtyFormSchema(t: TranslateFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { message: t('specialties.create.errors.nameRequired') })
      .max(MAXIMUM_SPECIALTY_NAME_LENGTH, { message: t('specialties.create.errors.nameTooLong') }),
  })
}

export type CreateSpecialtyFormValues = z.infer<ReturnType<typeof createSpecialtyFormSchema>>
