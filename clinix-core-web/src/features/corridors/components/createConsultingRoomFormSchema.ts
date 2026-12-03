import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MINIMUM_CONSULTING_ROOM_NUMBER } from '../corridorsValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const WHOLE_NUMBER_PATTERN = /^\d+$/

/** Mirrors clinix-core-server's `CreateConsultingRoomRequestValidator`: a positive whole number.
 * Kept as the raw text of the input until submit, so an empty or partial entry gets a clear
 * message instead of silently becoming `NaN`/`0`. */
export function createConsultingRoomFormSchema(t: TranslateFunction) {
  return z.object({
    number: z
      .string()
      .trim()
      .min(1, { message: t('corridors.rooms.errors.numberRequired') })
      .refine(
        (value) => WHOLE_NUMBER_PATTERN.test(value) && Number(value) >= MINIMUM_CONSULTING_ROOM_NUMBER,
        { message: t('corridors.rooms.errors.numberInvalid') },
      ),
  })
}

export type CreateConsultingRoomFormValues = z.infer<ReturnType<typeof createConsultingRoomFormSchema>>
