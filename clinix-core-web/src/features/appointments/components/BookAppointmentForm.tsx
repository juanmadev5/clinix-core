import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useAvailableSlots } from '../hooks/useAvailableSlots'
import { useCreateAppointment } from '../hooks/useCreateAppointment'
import { useMedicsBySpecialty } from '../hooks/useMedicsBySpecialty'
import { usePatientOptions } from '../hooks/usePatientOptions'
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

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const EMPTY_FIELD_RESET = { defaultValue: '' }

interface BookAppointmentFormProps {
  onBooked: (appointment: Appointment) => void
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
 * this screen's route guard. Cascades patient -> specialty -> médico -> date -> slot: choosing a
 * specialty resets the médico/slot choice (the médico list depends on it), and choosing a médico
 * or date resets the slot choice (the available-slots list depends on both).
 */
export function BookAppointmentForm({ onBooked }: BookAppointmentFormProps) {
  const { t } = useTranslation()
  const { createAppointment, isCreating, createError } = useCreateAppointment()
  const { patients, isLoading: isLoadingPatients } = usePatientOptions()
  const { specialties, isLoading: isLoadingSpecialties } = useSpecialtyOptions()
  const schema = useMemo(() => bookAppointmentFormSchema(t), [t])

  const [patientFilterText, setPatientFilterText] = useState('')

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
  const specialtyId = useWatch({ control, name: 'specialtyId' })
  const medicId = useWatch({ control, name: 'medicId' })
  const date = useWatch({ control, name: 'date' })

  const { medics, isLoading: isLoadingMedics } = useMedicsBySpecialty(specialtyId || null)
  const { slots, isLoading: isLoadingSlots } = useAvailableSlots(medicId || null, specialtyId || null, date || null)

  const normalizedFilter = patientFilterText.trim().toLowerCase()
  const filteredPatients = normalizedFilter
    ? patients.filter(
        (patient) =>
          patient.fullName.toLowerCase().includes(normalizedFilter) ||
          patient.documentId.toLowerCase().includes(normalizedFilter),
      )
    : patients

  const onSubmit = async (values: BookAppointmentFormValues) => {
    const bookedAppointment = await createAppointment(values)
    if (bookedAppointment) {
      reset()
      setPatientFilterText('')
      onBooked(bookedAppointment)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label htmlFor="patientFilter" className="text-sm font-medium text-text">
            {t('appointments.book.patientFilterLabel')}
          </label>
          <input
            id="patientFilter"
            type="text"
            value={patientFilterText}
            onChange={(event) => setPatientFilterText(event.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="patientId" className="text-sm font-medium text-text">
            {t('appointments.book.patientLabel')}
          </label>
          <select
            id="patientId"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('patientId')}
          >
            <option value="" disabled>
              {isLoadingPatients ? t('appointments.book.loadingPatients') : t('appointments.book.patientPlaceholder')}
            </option>
            {filteredPatients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.fullName} ({patient.documentId})
              </option>
            ))}
          </select>
          {errors.patientId && (
            <p className="text-sm text-danger" role="alert">
              {errors.patientId.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="specialtyId" className="text-sm font-medium text-text">
            {t('appointments.book.specialtyLabel')}
          </label>
          <select
            id="specialtyId"
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
            {...register('specialtyId', {
              onChange: () => {
                resetField('medicId', EMPTY_FIELD_RESET)
                resetField('startTime', EMPTY_FIELD_RESET)
              },
            })}
          >
            <option value="" disabled>
              {isLoadingSpecialties
                ? t('appointments.book.loadingSpecialties')
                : t('appointments.book.specialtyPlaceholder')}
            </option>
            {specialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {specialty.name}
              </option>
            ))}
          </select>
          {errors.specialtyId && (
            <p className="text-sm text-danger" role="alert">
              {errors.specialtyId.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="medicId" className="text-sm font-medium text-text">
            {t('appointments.book.medicLabel')}
          </label>
          <select
            id="medicId"
            disabled={!specialtyId || isLoadingMedics}
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
            {...register('medicId', {
              onChange: () => resetField('startTime', EMPTY_FIELD_RESET),
            })}
          >
            <option value="" disabled>
              {isLoadingMedics ? t('appointments.book.loadingMedics') : t('appointments.book.medicPlaceholder')}
            </option>
            {medics.map((medic) => (
              <option key={medic.id} value={medic.id}>
                {medic.firstName} {medic.lastName}
              </option>
            ))}
          </select>
          {errors.medicId && (
            <p className="text-sm text-danger" role="alert">
              {errors.medicId.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="date" className="text-sm font-medium text-text">
            {t('appointments.book.dateLabel')}
          </label>
          <input
            id="date"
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
          <label htmlFor="startTime" className="text-sm font-medium text-text">
            {t('appointments.book.slotLabel')}
          </label>
          <select
            id="startTime"
            disabled={!medicId || !date || isLoadingSlots}
            className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
            {...register('startTime')}
          >
            <option value="" disabled>
              {isLoadingSlots ? t('appointments.book.loadingSlots') : t('appointments.book.slotPlaceholder')}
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

      <button
        type="submit"
        disabled={isCreating}
        className="self-start rounded-md bg-primary px-4 py-2 font-medium text-on-accent transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isCreating ? t('appointments.book.submitting') : t('appointments.book.submit')}
      </button>
    </form>
  )
}
