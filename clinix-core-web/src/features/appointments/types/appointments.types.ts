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
export type PagedAppointmentResponseDto = components['schemas']['PagedResponseOfAppointmentResponse']
export type MedicSummaryResponseDto = components['schemas']['MedicSummaryResponse']
export type PagedMedicSummaryResponseDto = components['schemas']['PagedResponseOfMedicSummaryResponse']
export type PagedAvailableSlotResponseDto = components['schemas']['PagedResponseOfTimeOnly']

/** The booked-appointment lifecycle status - camelCase view model of the wire's snake_case enum.
 * `inProgress`/`completed` are unreachable through anything this slice builds (that's the later
 * sala-de-espera call-next/complete flow), but rendered anyway since the type allows them. */
export type AppointmentStatus = 'scheduled' | 'cancelled' | 'inProgress' | 'completed'

/** One booked appointment - the view model every appointments-feature response maps down to.
 * `patientId`/`medicId`/`specialtyId` are kept as raw ids rather than resolved names: there's no
 * batch name-lookup endpoint, and resolving each row's name with its own extra request doesn't
 * scale to a paginated list. */
export interface Appointment {
  id: string
  patientId: string
  medicId: string
  specialtyId: string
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
 * of what's sent, per `AppointmentsController`'s own documented behavior. */
export interface AppointmentListFilter {
  medicId?: string
  from?: string
  to?: string
}

export type AppointmentListPage = PagedResult<Appointment>
export type MedicSummaryListPage = PagedResult<MedicSummary>
export type AvailableSlotListPage = PagedResult<AvailableSlot>
