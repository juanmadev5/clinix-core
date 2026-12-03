import { z } from 'zod'
import type { useTranslation } from 'react-i18next'
import { todayAsIsoDate } from '../../../shared/utils/dates'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/**
 * Booking-form validation: a patient, specialty, médico and slot must all be selected, and the
 * chosen date can't be in the past - mirrors `createPatientFormSchema.ts`'s "not in the future"
 * date check, applied in the opposite direction. The slot itself (`startTime`) is validated for
 * presence only here; whether it's actually a grid-valid, still-available slot is the backend's
 * own `INVALID_APPOINTMENT_SLOT`/`APPOINTMENT_SLOT_UNAVAILABLE` checks, surfaced as a top-level
 * form error.
 */
export function bookAppointmentFormSchema(t: TranslateFunction) {
  return z.object({
    patientId: z.string().min(1, { message: t('appointments.book.errors.patientRequired') }),
    specialtyId: z.string().min(1, { message: t('appointments.book.errors.specialtyRequired') }),
    medicId: z.string().min(1, { message: t('appointments.book.errors.medicRequired') }),
    date: z
      .string()
      .min(1, { message: t('appointments.book.errors.dateRequired') })
      .refine((date) => date >= todayAsIsoDate(), {
        message: t('appointments.book.errors.dateInPast'),
      }),
    startTime: z.string().min(1, { message: t('appointments.book.errors.slotRequired') }),
  })
}

export type BookAppointmentFormValues = z.infer<ReturnType<typeof bookAppointmentFormSchema>>
