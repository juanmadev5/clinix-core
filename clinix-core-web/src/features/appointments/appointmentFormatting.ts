import { toHourMinute } from '../../shared/utils/dates'
import type { Appointment } from './types/appointments.types'

/** `HH:mm–HH:mm` for an appointment's slot. */
export function formatTimeRange(appointment: Pick<Appointment, 'startTime' | 'endTime'>): string {
  return `${toHourMinute(appointment.startTime)}–${toHourMinute(appointment.endTime)}`
}

/** The médico's display name, `First Last`. */
export function formatMedicName(appointment: Pick<Appointment, 'medicFirstName' | 'medicLastName'>): string {
  return `${appointment.medicFirstName} ${appointment.medicLastName}`
}
