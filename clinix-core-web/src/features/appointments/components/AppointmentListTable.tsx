import { useState } from 'react'
import type { ReactNode } from 'react'
import { CalendarClock, CalendarX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  InlineAlert,
  PanelBody,
  StatusDot,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  useShowToast,
} from '../../../shared/ui'
import type { StatusTone } from '../../../shared/ui'
import { formatDate } from '../../../shared/utils/dates'
import { formatMedicName, formatTimeRange } from '../appointmentFormatting'
import { useCancelAppointment } from '../hooks/useCancelAppointment'
import { APPOINTMENT_ALREADY_CANCELLED_CODE, APPOINTMENT_NOT_FOUND_CODE } from '../services/appointmentErrorCodes'
import type { Appointment, AppointmentStatus } from '../types/appointments.types'

interface AppointmentListTableProps {
  appointments: Appointment[]
  isLoading: boolean
  /** Called after a cancel actually succeeds, so the page can refetch the list. */
  onChanged: () => void
  canManageAppointments: boolean
  onReschedule: (appointment: Appointment) => void
  /** Shown in the empty state - the "book an appointment" action. */
  emptyStateAction?: ReactNode
}

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const SCHEDULED_STATUS: AppointmentStatus = 'scheduled'
const APPOINTMENT_COLUMN_COUNT = 7

const STATUS_TONES: Record<AppointmentStatus, StatusTone> = {
  scheduled: 'primary',
  inProgress: 'warning',
  completed: 'success',
  cancelled: 'neutral',
}

function getCancelErrorMessage(cancelError: AppError | null, t: TranslateFunction): string | null {
  if (!cancelError) {
    return null
  }
  if (cancelError.code === APPOINTMENT_ALREADY_CANCELLED_CODE) {
    return t('appointments.list.errors.alreadyCancelled')
  }
  if (cancelError.code === APPOINTMENT_NOT_FOUND_CODE) {
    return t('appointments.list.errors.appointmentNotFound')
  }
  return t('appointments.list.errors.cancelFailed')
}

/** The registered-appointments list - collapses into stacked cards on phones. Cancelling asks for
 * confirmation first, since it can't be undone. */
export function AppointmentListTable({
  appointments,
  isLoading,
  onChanged,
  canManageAppointments,
  onReschedule,
  emptyStateAction,
}: AppointmentListTableProps) {
  const { t, i18n } = useTranslation()
  const showToast = useShowToast()
  const { cancelAppointment, isCancelling, cancelError } = useCancelAppointment()
  const [appointmentPendingCancel, setAppointmentPendingCancel] = useState<Appointment | null>(null)

  const handleConfirmCancel = async () => {
    if (!appointmentPendingCancel) {
      return
    }
    const cancelledAppointment = await cancelAppointment(appointmentPendingCancel.id)
    setAppointmentPendingCancel(null)
    if (cancelledAppointment) {
      showToast(t('appointments.list.cancelSuccess'))
      onChanged()
    }
  }

  if (isLoading) {
    return <TableSkeleton label={t('appointments.list.loading')} columnCount={APPOINTMENT_COLUMN_COUNT} />
  }

  if (appointments.length === 0) {
    return <EmptyState icon={CalendarX} title={t('appointments.list.empty')} action={emptyStateAction} />
  }

  const cancelErrorMessage = getCancelErrorMessage(cancelError, t)

  return (
    <>
      {cancelErrorMessage && (
        <PanelBody>
          <InlineAlert>{cancelErrorMessage}</InlineAlert>
        </PanelBody>
      )}
      <Table isStackedOnMobile>
        <THead>
          <tr>
            <TH>{t('appointments.list.columns.date')}</TH>
            <TH>{t('appointments.list.columns.time')}</TH>
            <TH>{t('appointments.list.columns.patient')}</TH>
            <TH>{t('appointments.list.columns.medic')}</TH>
            <TH>{t('appointments.list.columns.specialty')}</TH>
            <TH>{t('appointments.list.columns.status')}</TH>
            <TH isLabelHidden align="end">
              {t('appointments.list.columns.actions')}
            </TH>
          </tr>
        </THead>
        <TBody>
          {appointments.map((appointment) => (
            <TR key={appointment.id}>
              <TD label={t('appointments.list.columns.date')}>
                <span className="font-medium">{formatDate(appointment.date, i18n.language)}</span>
              </TD>
              <TD label={t('appointments.list.columns.time')}>
                <span className="tabular-nums">{formatTimeRange(appointment)}</span>
              </TD>
              <TD label={t('appointments.list.columns.patient')}>
                <span className="font-medium">{appointment.patientFullName}</span>
              </TD>
              <TD label={t('appointments.list.columns.medic')}>{formatMedicName(appointment)}</TD>
              <TD label={t('appointments.list.columns.specialty')}>
                <span className="text-text-muted">{appointment.specialtyName}</span>
              </TD>
              <TD label={t('appointments.list.columns.status')}>
                <StatusDot tone={STATUS_TONES[appointment.status]} label={t(`appointments.list.status.${appointment.status}`)} />
              </TD>
              <TD isFullWidthOnMobile align="end">
                {canManageAppointments && appointment.status === SCHEDULED_STATUS && (
                  <div className="flex gap-2 *:flex-1 sm:justify-end sm:*:flex-none">
                    <Button size="sm" icon={CalendarClock} onClick={() => onReschedule(appointment)}>
                      {t('appointments.list.reschedule')}
                    </Button>
                    <Button
                      size="sm"
                      variant="dangerGhost"
                      icon={CalendarX}
                      onClick={() => setAppointmentPendingCancel(appointment)}
                    >
                      {t('appointments.list.cancel')}
                    </Button>
                  </div>
                )}
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>

      <ConfirmDialog
        isOpen={appointmentPendingCancel !== null}
        onClose={() => setAppointmentPendingCancel(null)}
        onConfirm={handleConfirmCancel}
        title={t('appointments.list.cancelConfirm.title')}
        description={t('appointments.list.cancelConfirm.description')}
        confirmLabel={t('appointments.list.cancelConfirm.confirm')}
        dismissLabel={t('appointments.list.cancelConfirm.dismiss')}
        isConfirming={isCancelling}
        confirmingLabel={t('appointments.list.cancelConfirm.confirming')}
      >
        {appointmentPendingCancel && (
          <p className="text-sm font-medium text-text">
            {appointmentPendingCancel.patientFullName} · {formatDate(appointmentPendingCancel.date, i18n.language)} ·{' '}
            {formatTimeRange(appointmentPendingCancel)}
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}
