import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { MAXIMUM_CONSULTING_ROOM_NUMBER, MINIMUM_CONSULTING_ROOM_NUMBER } from '../medicConfigurationValidationRules'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const WHOLE_NUMBER_PATTERN = /^\d+$/

/** Consulting-room-number form validation - mirrors `AssignConsultingRoomNumberRequestValidator`
 * (a positive integer). Clearing the number is a separate action, so the field is required here. */
export function consultingRoomNumberFormSchema(t: TranslateFunction) {
  return z.object({
    consultingRoomNumber: z
      .string()
      .trim()
      .min(1, { message: t('medicConfiguration.consultingRoom.errors.required') })
      .refine(
        (value) =>
          WHOLE_NUMBER_PATTERN.test(value) &&
          Number(value) >= MINIMUM_CONSULTING_ROOM_NUMBER &&
          Number(value) <= MAXIMUM_CONSULTING_ROOM_NUMBER,
        { message: t('medicConfiguration.consultingRoom.errors.notPositiveInteger') },
      ),
  })
}

export type ConsultingRoomNumberFormValues = z.infer<ReturnType<typeof consultingRoomNumberFormSchema>>
