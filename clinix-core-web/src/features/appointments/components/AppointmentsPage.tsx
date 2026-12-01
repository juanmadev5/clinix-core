import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { useAppointmentList } from '../hooks/useAppointmentList'
import type { Appointment, AppointmentListFilter } from '../types/appointments.types'
import { AppointmentListFilters } from './AppointmentListFilters'
import { AppointmentListTable } from './AppointmentListTable'
import { BookAppointmentForm } from './BookAppointmentForm'
import { RescheduleAppointmentForm } from './RescheduleAppointmentForm'

/**
 * The turnos screen: booking a new appointment, filtering/browsing the existing ones, and
 * cancelling/rescheduling a scheduled one - mirrors `PatientsPage`'s overall shape. The create
 * form is always shown here, same reasoning as `PatientsPage`'s own: booking and listing share the
 * exact same flat role gate (see `appointmentAccessRules.ts`), already enforced by this screen's
 * route guard.
 */
export function AppointmentsPage() {
  const { t } = useTranslation()
  const [medicId, setMedicId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null)

  const filter: AppointmentListFilter = useMemo(
    () => ({
      medicId: medicId || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
    [medicId, from, to],
  )

  const { appointments, page, totalPages, isLoading, listError, setPage, refetch } = useAppointmentList(filter)

  const handleBooked = () => {
    refetch()
  }

  const handleChanged = () => {
    refetch()
  }

  const handleRescheduled = () => {
    setReschedulingAppointment(null)
    refetch()
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 p-4 sm:p-6">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-semibold text-text">{t('appointments.book.title')}</h1>
          <p className="mt-1 text-sm text-text-muted">{t('appointments.book.subtitle')}</p>
        </div>
        <BookAppointmentForm onBooked={handleBooked} />
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text">{t('appointments.list.title')}</h2>
          <p className="mt-1 text-sm text-text-muted">{t('appointments.list.subtitle')}</p>
        </div>

        <AppointmentListFilters
          medicId={medicId}
          from={from}
          to={to}
          onMedicIdChange={setMedicId}
          onFromChange={setFrom}
          onToChange={setTo}
        />

        {reschedulingAppointment && (
          <RescheduleAppointmentForm
            appointment={reschedulingAppointment}
            onRescheduled={handleRescheduled}
            onDismiss={() => setReschedulingAppointment(null)}
          />
        )}

        {listError ? (
          <p className="text-sm text-danger" role="alert">
            {t('appointments.list.errors.generic')}
          </p>
        ) : (
          <>
            <AppointmentListTable
              appointments={appointments}
              isLoading={isLoading}
              onChanged={handleChanged}
              onReschedule={setReschedulingAppointment}
            />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </section>
    </div>
  )
}
