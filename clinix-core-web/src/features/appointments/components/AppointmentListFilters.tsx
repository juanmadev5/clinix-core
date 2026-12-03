import type { ChangeEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Field, Select, TextInput } from '../../../shared/ui'
import { useMedicsBySpecialty } from '../hooks/useMedicsBySpecialty'
import { useSpecialtyOptions } from '../hooks/useSpecialtyOptions'
import { APPOINTMENT_STATUSES } from '../types/appointments.types'
import type { AppointmentStatus } from '../types/appointments.types'
import { getSelectPlaceholderLabel } from './selectPlaceholder'

/** Which dates the list covers: today's agenda (the default), every date, or an explicit range. */
export type AppointmentDatePeriod = 'today' | 'allDates' | 'custom'

const DATE_PERIODS: readonly AppointmentDatePeriod[] = ['today', 'allDates', 'custom']
const ALL_STATUSES_VALUE = ''

interface AppointmentListFiltersProps {
  medicId: string
  status: AppointmentStatus | undefined
  datePeriod: AppointmentDatePeriod
  /** Only shown and applied while `datePeriod` is `custom`. */
  from: string
  to: string
  onMedicIdChange: (medicId: string) => void
  onStatusChange: (status: AppointmentStatus | undefined) => void
  onDatePeriodChange: (datePeriod: AppointmentDatePeriod) => void
  onFromChange: (from: string) => void
  onToChange: (to: string) => void
}

function toStatusFilterValue(selectedValue: string): AppointmentStatus | undefined {
  if (selectedValue === ALL_STATUSES_VALUE) {
    return undefined
  }
  return selectedValue as AppointmentStatus
}

/**
 * The appointment list's own filters. The backend has no "list every médico" endpoint reachable
 * by `reception`/`medic`/`special` - only médicos-by-specialty - so the médico filter is reached
 * by first picking a specialty, same cascading shape `BookAppointmentForm` already uses. Only
 * meaningfully narrows the list for `reception`: `medic`/`special` are auto-scoped to their own
 * appointments server-side regardless of what's selected here (see `AppointmentListFilter`'s own
 * doc comment), so showing it to them anyway is harmless, not incorrect. The period defaults to
 * today's agenda; "all dates" drops the date filter, "custom range" reveals from/to.
 */
export function AppointmentListFilters({
  medicId,
  status,
  datePeriod,
  from,
  to,
  onMedicIdChange,
  onStatusChange,
  onDatePeriodChange,
  onFromChange,
  onToChange,
}: AppointmentListFiltersProps) {
  const { t } = useTranslation()
  const { specialties, isLoading: isLoadingSpecialties } = useSpecialtyOptions()
  const [specialtyId, setSpecialtyId] = useState('')
  const { medics, isLoading: isLoadingMedics } = useMedicsBySpecialty(specialtyId || null)

  const handleSpecialtyChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setSpecialtyId(event.target.value)
    onMedicIdChange('')
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      <Field label={t('appointments.list.filters.periodLabel')}>
        <Select
          value={datePeriod}
          onChange={(event) => onDatePeriodChange(event.target.value as AppointmentDatePeriod)}
        >
          {DATE_PERIODS.map((period) => (
            <option key={period} value={period}>
              {t(`appointments.list.filters.periods.${period}`)}
            </option>
          ))}
        </Select>
      </Field>

      <Field label={t('appointments.list.filters.statusLabel')}>
        <Select
          value={status ?? ALL_STATUSES_VALUE}
          onChange={(event) => onStatusChange(toStatusFilterValue(event.target.value))}
        >
          <option value={ALL_STATUSES_VALUE}>{t('appointments.list.filters.allStatuses')}</option>
          {APPOINTMENT_STATUSES.map((statusOption) => (
            <option key={statusOption} value={statusOption}>
              {t(`appointments.list.status.${statusOption}`)}
            </option>
          ))}
        </Select>
      </Field>

      <Field label={t('appointments.list.filters.specialtyLabel')}>
        <Select value={specialtyId} onChange={handleSpecialtyChange}>
          <option value="">
            {getSelectPlaceholderLabel(
              isLoadingSpecialties,
              t('appointments.list.filters.loadingSpecialties'),
              t('appointments.list.filters.allSpecialties'),
            )}
          </option>
          {specialties.map((specialty) => (
            <option key={specialty.id} value={specialty.id}>
              {specialty.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label={t('appointments.list.filters.medicLabel')}>
        <Select value={medicId} disabled={!specialtyId} onChange={(event) => onMedicIdChange(event.target.value)}>
          <option value="">
            {getSelectPlaceholderLabel(
              isLoadingMedics,
              t('appointments.list.filters.loadingMedics'),
              t('appointments.list.filters.allMedics'),
            )}
          </option>
          {medics.map((medic) => (
            <option key={medic.id} value={medic.id}>
              {medic.firstName} {medic.lastName}
            </option>
          ))}
        </Select>
      </Field>

      {datePeriod === 'custom' && (
        <>
          <Field label={t('appointments.list.filters.fromLabel')}>
            <TextInput type="date" value={from} max={to || undefined} onChange={(event) => onFromChange(event.target.value)} />
          </Field>

          <Field label={t('appointments.list.filters.toLabel')}>
            <TextInput type="date" value={to} min={from || undefined} onChange={(event) => onToChange(event.target.value)} />
          </Field>
        </>
      )}
    </div>
  )
}
