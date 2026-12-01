import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { todayAsIsoDate } from '../../../shared/utils/dates'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Reschedule-form validation: a new date/slot must be selected, and the chosen date can't be in
 * the past - same "not in the past" rule as `bookAppointmentFormSchema.ts`, kept as its own
 * self-contained schema since this form collects a different field set (no patient/specialty/
 * médico - those stay whatever the existing appointment already has).
 */
export function rescheduleAppointmentFormSchema(t: TranslateFunction) {
  return z.object({
    date: z
      .string()
      .min(1, { message: t('appointments.reschedule.errors.dateRequired') })
      .refine((date) => date >= todayAsIsoDate(), {
        message: t('appointments.reschedule.errors.dateInPast'),
      }),
    startTime: z.string().min(1, { message: t('appointments.reschedule.errors.slotRequired') }),
  })
}

export type RescheduleAppointmentFormValues = z.infer<ReturnType<typeof rescheduleAppointmentFormSchema>>
