import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useAvailableSlots } from '../hooks/useAvailableSlots'
import { useRescheduleAppointment } from '../hooks/useRescheduleAppointment'
import {
  APPOINTMENT_ACTION_NOT_ALLOWED_CODE,
  APPOINTMENT_ALREADY_CANCELLED_CODE,
  APPOINTMENT_NOT_FOUND_CODE,
  APPOINTMENT_SLOT_UNAVAILABLE_CODE,
  INVALID_APPOINTMENT_SLOT_CODE,
} from '../services/appointmentErrorCodes'
import type { Appointment } from '../types/appointments.types'
import { rescheduleAppointmentFormSchema } from './rescheduleAppointmentFormSchema'
import type { RescheduleAppointmentFormValues } from './rescheduleAppointmentFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const EMPTY_FIELD_RESET = { defaultValue: '' }

interface RescheduleAppointmentFormProps {
  appointment: Appointment
  onRescheduled: (appointment: Appointment) => void
  onDismiss: () => void
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === APPOINTMENT_SLOT_UNAVAILABLE_CODE) {
    return t('appointments.reschedule.errors.slotUnavailable')
  }
  if (error.code === INVALID_APPOINTMENT_SLOT_CODE) {
    return t('appointments.reschedule.errors.invalidSlot')
  }
  if (error.code === APPOINTMENT_NOT_FOUND_CODE) {
    return t('appointments.reschedule.errors.appointmentNotFound')
  }
  if (error.code === APPOINTMENT_ALREADY_CANCELLED_CODE) {
    return t('appointments.reschedule.errors.alreadyCancelled')
  }
  if (error.code === APPOINTMENT_ACTION_NOT_ALLOWED_CODE) {
    return t('appointments.reschedule.errors.actionNotAllowed')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('appointments.reschedule.errors.validationFailed')
  }
  return t('appointments.reschedule.errors.generic')
}

/**
 * Moves one existing, not-yet-cancelled appointment to a new date/slot. The médico/specialty stay
 * fixed (the ones the appointment already has) - only the date and available-slot picker, re-
 * fetched whenever the date changes, mirroring `BookAppointmentForm`'s own slot-picking flow.
 */
export function RescheduleAppointmentForm({ appointment, onRescheduled, onDismiss }: RescheduleAppointmentFormProps) {
  const { t } = useTranslation()
  const { rescheduleAppointment, isRescheduling, rescheduleError } = useRescheduleAppointment()
  const schema = useMemo(() => rescheduleAppointmentFormSchema(t), [t])

  const {
    register,
    handleSubmit,
    control,
    resetField,
    formState: { errors },
  } = useForm<RescheduleAppointmentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { date: '', startTime: '' },
  })

  // `useWatch` rather than `useForm()`'s own `watch()` function - see `BookAppointmentForm.tsx`'s
  // identical comment on why.
  const date = useWatch({ control, name: 'date' })
  const { slots, isLoading: isLoadingSlots } = useAvailableSlots(appointment.medicId, appointment.specialtyId, date || null)

  const onSubmit = async (values: RescheduleAppointmentFormValues) => {
    const rescheduledAppointment = await rescheduleAppointment(appointment.id, values)
    if (rescheduledAppointment) {
      onRescheduled(rescheduledAppointment)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(rescheduleError, t)

  return (
    <div className="flex flex-col gap-4 border-l-4 border-primary bg-surface p-4">
      <div>
        <h3 className="text-base font-semibold text-text">{t('appointments.reschedule.title')}</h3>
        <p className="mt-1 text-sm text-text-muted">{t('appointments.reschedule.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="rescheduleDate" className="text-sm font-medium text-text">
              {t('appointments.reschedule.dateLabel')}
            </label>
            <input
              id="rescheduleDate"
              type="date"
              className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
              {...register('date', {
                onChange: () => resetField('startTime', EMPTY_FIELD_RESET),
              })}
            />
            {errors.date && (
              <p className="text-sm text-danger" role="alert">
                {errors.date.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="rescheduleStartTime" className="text-sm font-medium text-text">
              {t('appointments.reschedule.slotLabel')}
            </label>
            <select
              id="rescheduleStartTime"
              disabled={!date || isLoadingSlots}
              className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
              {...register('startTime')}
            >
              <option value="" disabled>
                {isLoadingSlots
                  ? t('appointments.reschedule.loadingSlots')
                  : t('appointments.reschedule.slotPlaceholder')}
              </option>
              {slots.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
            {errors.startTime && (
              <p className="text-sm text-danger" role="alert">
                {errors.startTime.message}
              </p>
            )}
          </div>
        </div>

        {topLevelErrorMessage && (
          <p className="text-sm text-danger" role="alert">
            {topLevelErrorMessage}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={isRescheduling}
            className="self-start rounded-md bg-primary px-4 py-2 font-medium text-on-accent transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRescheduling ? t('appointments.reschedule.submitting') : t('appointments.reschedule.submit')}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="self-start rounded-md border border-border px-4 py-2 font-medium text-text transition-colors hover:bg-background"
          >
            {t('appointments.reschedule.dismiss')}
          </button>
        </div>
      </form>
    </div>
  )
}
