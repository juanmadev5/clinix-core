import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useController, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { Button, Field, FormActions, InlineAlert, Select, TextInput } from '../../../shared/ui'
import { todayAsIsoDate } from '../../../shared/utils/dates'
import type { Patient } from '../../patients/types/patients.types'
import { useAvailableSlots } from '../hooks/useAvailableSlots'
import { useCreateAppointment } from '../hooks/useCreateAppointment'
import { useMedicsBySpecialty } from '../hooks/useMedicsBySpecialty'
import { useSpecialtyOptions } from '../hooks/useSpecialtyOptions'
import {
  APPOINTMENT_ACTION_NOT_ALLOWED_CODE,
  APPOINTMENT_SLOT_UNAVAILABLE_CODE,
  INVALID_APPOINTMENT_SLOT_CODE,
  MEDIC_SPECIALTY_NOT_ENABLED_CODE,
  PATIENT_NOT_FOUND_CODE,
} from '../services/appointmentErrorCodes'
import type { Appointment } from '../types/appointments.types'
import { bookAppointmentFormSchema } from './bookAppointmentFormSchema'
import type { BookAppointmentFormValues } from './bookAppointmentFormSchema'
import { BookingStep } from './BookingStep'
import { PatientSearchCombobox } from './PatientSearchCombobox'
import { SlotPicker } from './SlotPicker'
import { getSelectPlaceholderLabel } from './selectPlaceholder'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const EMPTY_FIELD_RESET = { defaultValue: '' }

interface BookAppointmentFormProps {
  onBooked: (appointment: Appointment) => void
  /** When given, offers a "Cancel" button next to submit (e.g. to close the dialog it's in). */
  onCancel?: () => void
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === APPOINTMENT_SLOT_UNAVAILABLE_CODE) {
    return t('appointments.book.errors.slotUnavailable')
  }
  if (error.code === INVALID_APPOINTMENT_SLOT_CODE) {
    return t('appointments.book.errors.invalidSlot')
  }
  if (error.code === MEDIC_SPECIALTY_NOT_ENABLED_CODE) {
    return t('appointments.book.errors.medicSpecialtyNotEnabled')
  }
  if (error.code === PATIENT_NOT_FOUND_CODE) {
    return t('appointments.book.errors.patientNotFound')
  }
  if (error.code === APPOINTMENT_ACTION_NOT_ALLOWED_CODE) {
    return t('appointments.book.errors.actionNotAllowed')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('appointments.book.errors.validationFailed')
  }
  return t('appointments.book.errors.generic')
}

/**
 * The turno-booking form, rendered for any role that reaches `AppointmentsPage` - `reception`/
 * `medic`/`special` only, per `appointmentAccessRules.ts`'s flat role gate, already enforced by
 * this screen's route guard. The patient is found by typing (name or document id) rather than
 * scrolled for in a full list. Laid out as numbered steps that cascade patient -> specialty ->
 * médico -> date -> slot: choosing a specialty resets the médico/slot choice (the médico list
 * depends on it), and choosing a médico or date resets the slot choice (the available-slots list
 * depends on both).
 */
export function BookAppointmentForm({ onBooked, onCancel }: BookAppointmentFormProps) {
  const { t } = useTranslation()
  const { createAppointment, isCreating, createError } = useCreateAppointment()
  const { specialties, isLoading: isLoadingSpecialties } = useSpecialtyOptions()
  const schema = useMemo(() => bookAppointmentFormSchema(t), [t])

  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)

  const {
    register,
    handleSubmit,
    control,
    resetField,
    reset,
    formState: { errors },
  } = useForm<BookAppointmentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { patientId: '', specialtyId: '', medicId: '', date: '', startTime: '' },
  })

  // `useWatch` rather than `useForm()`'s own `watch()` function - the latter is a known React
  // Compiler incompatibility (its returned function can't be memoized safely), `useWatch` isn't.
  const { field: patientIdField } = useController({ control, name: 'patientId' })
  const patientId = patientIdField.value
  const specialtyId = useWatch({ control, name: 'specialtyId' })
  const medicId = useWatch({ control, name: 'medicId' })
  const date = useWatch({ control, name: 'date' })
  const startTime = useWatch({ control, name: 'startTime' })

  const { medics, isLoading: isLoadingMedics } = useMedicsBySpecialty(specialtyId || null)
  const { slots, isLoading: isLoadingSlots } = useAvailableSlots(medicId || null, specialtyId || null, date || null)

  const handleSelectedPatientChange = (patient: Patient | null) => {
    setSelectedPatient(patient)
    patientIdField.onChange(patient?.id ?? '')
  }

  const onSubmit = async (values: BookAppointmentFormValues) => {
    const bookedAppointment = await createAppointment(values)
    if (bookedAppointment) {
      reset()
      setSelectedPatient(null)
      onBooked(bookedAppointment)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
      <ol className="flex flex-col">
        <BookingStep stepNumber={1} isComplete={Boolean(patientId)}>
          <Field
            label={t('appointments.book.patientLabel')}
            hint={t('appointments.book.patientSearch.hint')}
            error={errors.patientId?.message}
          >
            <PatientSearchCombobox
              selectedPatient={selectedPatient}
              onSelectedPatientChange={handleSelectedPatientChange}
              onBlur={patientIdField.onBlur}
            />
          </Field>
        </BookingStep>

        <BookingStep stepNumber={2} isComplete={Boolean(specialtyId)}>
          <Field label={t('appointments.book.specialtyLabel')} error={errors.specialtyId?.message}>
            <Select
              {...register('specialtyId', {
                onChange: () => {
                  resetField('medicId', EMPTY_FIELD_RESET)
                  resetField('startTime', EMPTY_FIELD_RESET)
                },
              })}
            >
              <option value="" disabled>
                {getSelectPlaceholderLabel(
                  isLoadingSpecialties,
                  t('appointments.book.loadingSpecialties'),
                  t('appointments.book.specialtyPlaceholder'),
                )}
              </option>
              {specialties.map((specialty) => (
                <option key={specialty.id} value={specialty.id}>
                  {specialty.name}
                </option>
              ))}
            </Select>
          </Field>
        </BookingStep>

        <BookingStep stepNumber={3} isComplete={Boolean(medicId)}>
          <Field label={t('appointments.book.medicLabel')} error={errors.medicId?.message}>
            <Select
              disabled={!specialtyId || isLoadingMedics}
              {...register('medicId', {
                onChange: () => resetField('startTime', EMPTY_FIELD_RESET),
              })}
            >
              <option value="" disabled>
                {getSelectPlaceholderLabel(
                  isLoadingMedics,
                  t('appointments.book.loadingMedics'),
                  t('appointments.book.medicPlaceholder'),
                )}
              </option>
              {medics.map((medic) => (
                <option key={medic.id} value={medic.id}>
                  {medic.firstName} {medic.lastName}
                </option>
              ))}
            </Select>
          </Field>
        </BookingStep>

        <BookingStep stepNumber={4} isComplete={Boolean(date)}>
          <Field label={t('appointments.book.dateLabel')} error={errors.date?.message} className="sm:max-w-xs">
            <TextInput
              type="date"
              min={todayAsIsoDate()}
              {...register('date', {
                onChange: () => resetField('startTime', EMPTY_FIELD_RESET),
              })}
            />
          </Field>
        </BookingStep>

        <BookingStep stepNumber={5} isComplete={Boolean(startTime)}>
          <SlotPicker
            legend={t('appointments.book.slotLabel')}
            slots={slots}
            isLoading={isLoadingSlots}
            isDisabled={!medicId || !date}
            disabledHint={t('appointments.book.slotHint')}
            noSlotsMessage={t('appointments.book.noSlots')}
            loadingLabel={t('appointments.book.loadingSlots')}
            error={errors.startTime?.message}
            registration={register('startTime')}
          />
        </BookingStep>
      </ol>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        {onCancel && <Button onClick={onCancel}>{t('common.cancel')}</Button>}
        <Button type="submit" variant="primary" isLoading={isCreating} loadingLabel={t('appointments.book.submitting')}>
          {t('appointments.book.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
