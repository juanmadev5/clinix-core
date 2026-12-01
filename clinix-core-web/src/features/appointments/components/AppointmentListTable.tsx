import { useTranslation } from 'react-i18next'
import { useCancelAppointment } from '../hooks/useCancelAppointment'
import { APPOINTMENT_ALREADY_CANCELLED_CODE, APPOINTMENT_NOT_FOUND_CODE } from '../services/appointmentErrorCodes'
import type { Appointment, AppointmentStatus } from '../types/appointments.types'

interface AppointmentListTableProps {
  appointments: Appointment[]
  isLoading: boolean
  /** Called after a cancel actually succeeds, so the page can refetch the list. */
  onChanged: () => void
  onReschedule: (appointment: Appointment) => void
}

const SCHEDULED_STATUS: AppointmentStatus = 'scheduled'

/** The registered-appointments list - a flat-bordered table, per the "no SaaS card kit, flat
 * borders for tables" visual-design convention. Patient/médico/specialty render as raw ids: there
 * is no batch name-lookup endpoint, and resolving each row's name with its own extra request
 * doesn't scale to a paginated list - a known, accepted simplification for this slice. */
export function AppointmentListTable({ appointments, isLoading, onChanged, onReschedule }: AppointmentListTableProps) {
  const { t } = useTranslation()
  const { cancelAppointment, isCancelling, cancelError } = useCancelAppointment()

  const handleCancel = async (appointmentId: string) => {
    const cancelledAppointment = await cancelAppointment(appointmentId)
    if (cancelledAppointment) {
      onChanged()
    }
  }

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('appointments.list.loading')}</p>
  }

  if (appointments.length === 0) {
    return <p className="text-sm text-text-muted">{t('appointments.list.empty')}</p>
  }

  const cancelErrorMessage = (() => {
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
  })()

  return (
    <div className="flex flex-col gap-3">
      {cancelErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {cancelErrorMessage}
        </p>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-background text-text-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('appointments.list.columns.patient')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('appointments.list.columns.medic')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('appointments.list.columns.specialty')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('appointments.list.columns.date')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('appointments.list.columns.time')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('appointments.list.columns.status')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('appointments.list.columns.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((appointment) => (
              <tr key={appointment.id} className="border-t border-border">
                <td className="whitespace-nowrap px-3 py-2 text-text">{appointment.patientId}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text">{appointment.medicId}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text">{appointment.specialtyId}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text">{appointment.date}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  {appointment.startTime} - {appointment.endTime}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  {t(`appointments.list.status.${appointment.status}`)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  {appointment.status === SCHEDULED_STATUS && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onReschedule(appointment)}
                        className="rounded-md border border-border px-2 py-1 text-xs font-medium text-text transition-colors hover:bg-background"
                      >
                        {t('appointments.list.reschedule')}
                      </button>
                      <button
                        type="button"
                        disabled={isCancelling}
                        onClick={() => handleCancel(appointment.id)}
                        className="rounded-md border border-border px-2 py-1 text-xs font-medium text-danger transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {t('appointments.list.cancel')}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
