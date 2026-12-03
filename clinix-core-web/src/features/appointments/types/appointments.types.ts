import type { components } from '../../../shared/api/generated-types'
import type { PagedResult } from '../../../shared/api/pagedResponse'

/**
 * Wire-format DTOs for `AppointmentsController`/`MedicAvailableSlotsController`/the
 * médicos-by-specialty endpoint - sourced from the generated OpenAPI schema
 * (`shared/api/generated-types.ts`), never hand-written, so they can never drift from
 * clinix-core-server's real contract.
 */
export type AppointmentResponseDto = components['schemas']['AppointmentResponse']
export type AppointmentStatusDto = components['schemas']['AppointmentStatus']
export type CreateAppointmentRequestDto = components['schemas']['CreateAppointmentRequest']
export type RescheduleAppointmentRequestDto = components['schemas']['RescheduleAppointmentRequest']
export type PagedAppointmentResponseDto = components['schemas']['AppointmentListResponse']
export type MedicSummaryResponseDto = components['schemas']['MedicSummaryResponse']
export type PagedMedicSummaryResponseDto = components['schemas']['PagedResponseOfMedicSummaryResponse']
export type PagedAvailableSlotResponseDto = components['schemas']['PagedResponseOfTimeOnly']

/** The booked-appointment lifecycle status - camelCase view model of the wire's snake_case enum.
 * `inProgress`/`completed` are reached through the sala-de-espera call-next/complete flow, not
 * through anything this slice does itself. */
export type AppointmentStatus = 'scheduled' | 'cancelled' | 'inProgress' | 'completed'

/** One booked appointment - the view model every appointments-feature response maps down to. The
 * patient/médico/specialty names arrive already resolved in the same response, next to their ids. */
export interface Appointment {
  id: string
  patientId: string
  patientFullName: string
  medicId: string
  medicFirstName: string
  medicLastName: string
  specialtyId: string
  specialtyName: string
  /** `YYYY-MM-DD`. */
  date: string
  /** `HH:mm:ss`. */
  startTime: string
  /** `HH:mm:ss`. */
  endTime: string
  status: AppointmentStatus
}

/** A médico who has a given specialty enabled - the view model the booking form's médico picker
 * and the appointment list's médico filter both render. */
export interface MedicSummary {
  id: string
  firstName: string
  lastName: string
}

/** One of a médico's calculated available start times for a given specialty/date - just the
 * `HH:mm:ss` string itself, matching the wire format exactly. */
export type AvailableSlot = string

/** The data the booking form collects - camelCase view model, mapped to
 * `CreateAppointmentRequestDto` at the service boundary. */
export interface CreateAppointmentInput {
  patientId: string
  medicId: string
  specialtyId: string
  date: string
  startTime: string
}

/** The data the reschedule form collects - camelCase view model, mapped to
 * `RescheduleAppointmentRequestDto` at the service boundary. The médico/specialty stay whatever
 * the existing appointment already has - only the slot itself moves. */
export interface RescheduleAppointmentInput {
  date: string
  startTime: string
}

/** The appointment list's own filters - all optional. `medicId` is only meaningfully applied for
 * `reception` server-side; `medic`/`special` are auto-scoped to their own appointments regardless
 * of what's sent, per `AppointmentsController`'s own documented behavior. With `from`/`to` set the
 * server orders the result as an agenda (date, then start time, earliest first). */
export interface AppointmentListFilter {
  medicId?: string
  status?: AppointmentStatus
  from?: string
  to?: string
}

/** Every status, in lifecycle order - the status filter's options. */
export const APPOINTMENT_STATUSES: readonly AppointmentStatus[] = ['scheduled', 'inProgress', 'completed', 'cancelled']

export type AppointmentListPage = PagedResult<Appointment> & { canManageAppointments: boolean }
export type MedicSummaryListPage = PagedResult<MedicSummary>
export type AvailableSlotListPage = PagedResult<AvailableSlot>
