import type { ChangeEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMedicsBySpecialty } from '../hooks/useMedicsBySpecialty'
import { useSpecialtyOptions } from '../hooks/useSpecialtyOptions'

interface AppointmentListFiltersProps {
  medicId: string
  from: string
  to: string
  onMedicIdChange: (medicId: string) => void
  onFromChange: (from: string) => void
  onToChange: (to: string) => void
}

/**
 * The appointment list's own filters. The backend has no "list every médico" endpoint reachable
 * by `reception`/`medic`/`special` - only médicos-by-specialty - so the médico filter is reached
 * by first picking a specialty, same cascading shape `BookAppointmentForm` already uses. Only
 * meaningfully narrows the list for `reception`: `medic`/`special` are auto-scoped to their own
 * appointments server-side regardless of what's selected here (see `AppointmentListFilter`'s own
 * doc comment), so showing it to them anyway is harmless, not incorrect.
 */
export function AppointmentListFilters({
  medicId,
  from,
  to,
  onMedicIdChange,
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
    <div className="grid gap-4 sm:grid-cols-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="filterSpecialty" className="text-sm font-medium text-text">
          {t('appointments.list.filters.specialtyLabel')}
        </label>
        <select
          id="filterSpecialty"
          value={specialtyId}
          onChange={handleSpecialtyChange}
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
        >
          <option value="">
            {isLoadingSpecialties
              ? t('appointments.list.filters.loadingSpecialties')
              : t('appointments.list.filters.allSpecialties')}
          </option>
          {specialties.map((specialty) => (
            <option key={specialty.id} value={specialty.id}>
              {specialty.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="filterMedic" className="text-sm font-medium text-text">
          {t('appointments.list.filters.medicLabel')}
        </label>
        <select
          id="filterMedic"
          value={medicId}
          disabled={!specialtyId}
          onChange={(event) => onMedicIdChange(event.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="">
            {isLoadingMedics ? t('appointments.list.filters.loadingMedics') : t('appointments.list.filters.allMedics')}
          </option>
          {medics.map((medic) => (
            <option key={medic.id} value={medic.id}>
              {medic.firstName} {medic.lastName}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="filterFrom" className="text-sm font-medium text-text">
          {t('appointments.list.filters.fromLabel')}
        </label>
        <input
          id="filterFrom"
          type="date"
          value={from}
          onChange={(event) => onFromChange(event.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="filterTo" className="text-sm font-medium text-text">
          {t('appointments.list.filters.toLabel')}
        </label>
        <input
          id="filterTo"
          type="date"
          value={to}
          onChange={(event) => onToChange(event.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
        />
      </div>
    </div>
  )
}
