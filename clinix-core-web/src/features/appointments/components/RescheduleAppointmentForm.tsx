import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { Button, Field, FormActions, InlineAlert, TextInput } from '../../../shared/ui'
import { todayAsIsoDate } from '../../../shared/utils/dates'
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
import { SlotPicker } from './SlotPicker'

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
 * fetched whenever the date changes, mirroring `BookAppointmentForm`'s own slot-picking flow. Its
 * title/context come from the dialog it's shown in.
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
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field label={t('appointments.reschedule.dateLabel')} error={errors.date?.message} className="sm:max-w-xs">
        <TextInput
          type="date"
          min={todayAsIsoDate()}
          {...register('date', {
            onChange: () => resetField('startTime', EMPTY_FIELD_RESET),
          })}
        />
      </Field>

      <SlotPicker
        legend={t('appointments.reschedule.slotLabel')}
        slots={slots}
        isLoading={isLoadingSlots}
        isDisabled={!date}
        disabledHint={t('appointments.reschedule.slotHint')}
        noSlotsMessage={t('appointments.reschedule.noSlots')}
        loadingLabel={t('appointments.reschedule.loadingSlots')}
        error={errors.startTime?.message}
        registration={register('startTime')}
      />

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        <Button onClick={onDismiss}>{t('appointments.reschedule.dismiss')}</Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={isRescheduling}
          loadingLabel={t('appointments.reschedule.submitting')}
        >
          {t('appointments.reschedule.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
