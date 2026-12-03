import { useMemo, useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import {
  Button,
  Dialog,
  InlineAlert,
  PageContainer,
  PageHeader,
  Panel,
  PanelBody,
  useShowToast,
} from '../../../shared/ui'
import { formatDate, todayAsIsoDate } from '../../../shared/utils/dates'
import { formatTimeRange } from '../appointmentFormatting'
import { useAppointmentList } from '../hooks/useAppointmentList'
import type { Appointment, AppointmentListFilter, AppointmentStatus } from '../types/appointments.types'
import { AppointmentListFilters } from './AppointmentListFilters'
import type { AppointmentDatePeriod } from './AppointmentListFilters'
import { AppointmentListTable } from './AppointmentListTable'
import { BookAppointmentForm } from './BookAppointmentForm'
import { RescheduleAppointmentForm } from './RescheduleAppointmentForm'

/**
 * The turnos screen: filtering/browsing the booked appointments, booking a new one from a dialog,
 * and cancelling/rescheduling a scheduled one. Opens on today's agenda in time order.
 */
export function AppointmentsPage() {
  const { t, i18n } = useTranslation()
  const showToast = useShowToast()
  const [medicId, setMedicId] = useState('')
  const [status, setStatus] = useState<AppointmentStatus | undefined>(undefined)
  const [datePeriod, setDatePeriod] = useState<AppointmentDatePeriod>('today')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const today = todayAsIsoDate()
  const [isBookDialogOpen, setIsBookDialogOpen] = useState(false)
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null)

  const filter: AppointmentListFilter = useMemo(() => {
    let from: string | undefined
    let to: string | undefined
    if (datePeriod === 'today') {
      from = today
      to = today
    } else if (datePeriod === 'custom') {
      from = customFrom || undefined
      to = customTo || undefined
    }
    return { medicId: medicId || undefined, status, from, to }
  }, [medicId, status, datePeriod, customFrom, customTo, today])

  const handleDatePeriodChange = (nextDatePeriod: AppointmentDatePeriod) => {
    setDatePeriod(nextDatePeriod)
    if (nextDatePeriod === 'custom' && !customFrom && !customTo) {
      setCustomFrom(today)
      setCustomTo(today)
    }
  }

  const { canManageAppointments, appointments, page, totalPages, isLoading, listError, setPage, refetch } = useAppointmentList(filter)

  const describeSlot = (appointment: Appointment) => ({
    date: formatDate(appointment.date, i18n.language),
    time: formatTimeRange(appointment),
  })

  const handleBooked = (appointment: Appointment) => {
    setIsBookDialogOpen(false)
    showToast(t('appointments.book.success', describeSlot(appointment)))
    refetch()
  }

  const handleRescheduled = (appointment: Appointment) => {
    setReschedulingAppointment(null)
    showToast(t('appointments.reschedule.success', describeSlot(appointment)))
    refetch()
  }

  const bookAction = canManageAppointments && (
    <Button variant="primary" icon={CalendarPlus} onClick={() => setIsBookDialogOpen(true)}>
      {t('appointments.list.newAppointment')}
    </Button>
  )

  let rescheduleDescription: string | undefined
  if (reschedulingAppointment) {
    rescheduleDescription = t('appointments.reschedule.currentSlot', describeSlot(reschedulingAppointment))
  }

  return (
    <PageContainer>
      <PageHeader title={t('appointments.list.title')} description={t('appointments.list.subtitle')} actions={bookAction} />

      <Panel
        isFlush
        toolbar={
          <AppointmentListFilters
            medicId={medicId}
            status={status}
            datePeriod={datePeriod}
            from={customFrom}
            to={customTo}
            onMedicIdChange={setMedicId}
            onStatusChange={setStatus}
            onDatePeriodChange={handleDatePeriodChange}
            onFromChange={setCustomFrom}
            onToChange={setCustomTo}
          />
        }
      >
        {listError && (
          <PanelBody>
            <InlineAlert>{t('appointments.list.errors.generic')}</InlineAlert>
          </PanelBody>
        )}
        {!listError && (
          <>
            <AppointmentListTable
              appointments={appointments}
              isLoading={isLoading}
              onChanged={refetch}
              canManageAppointments={canManageAppointments}
              onReschedule={setReschedulingAppointment}
              emptyStateAction={bookAction}
            />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Panel>

      <Dialog
        isOpen={canManageAppointments && isBookDialogOpen}
        onClose={() => setIsBookDialogOpen(false)}
        title={t('appointments.book.title')}
        description={t('appointments.book.subtitle')}
        size="lg"
      >
        <BookAppointmentForm onBooked={handleBooked} onCancel={() => setIsBookDialogOpen(false)} />
      </Dialog>

      <Dialog
        isOpen={canManageAppointments && reschedulingAppointment !== null}
        onClose={() => setReschedulingAppointment(null)}
        title={t('appointments.reschedule.title')}
        description={rescheduleDescription}
      >
        {reschedulingAppointment && (
          <RescheduleAppointmentForm
            appointment={reschedulingAppointment}
            onRescheduled={handleRescheduled}
            onDismiss={() => setReschedulingAppointment(null)}
          />
        )}
      </Dialog>
    </PageContainer>
  )
}
