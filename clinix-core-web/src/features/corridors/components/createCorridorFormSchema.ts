import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_CORRIDOR_NAME_LENGTH } from '../corridorsValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/** Mirrors clinix-core-server's `CreateCorridorRequestValidator`: a non-empty name up to 100
 * characters. */
export function createCorridorFormSchema(t: TranslateFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { message: t('corridors.create.errors.nameRequired') })
      .max(MAXIMUM_CORRIDOR_NAME_LENGTH, {
        message: t('corridors.create.errors.nameTooLong', { max: MAXIMUM_CORRIDOR_NAME_LENGTH }),
      }),
  })
}

export type CreateCorridorFormValues = z.infer<ReturnType<typeof createCorridorFormSchema>>
