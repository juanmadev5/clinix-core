import { HttpAppointmentsService } from './httpAppointmentsService'
import type { AppointmentsService } from './appointmentsService'

export const appointmentsService: AppointmentsService = new HttpAppointmentsService()

export type { AppointmentsService } from './appointmentsService'
