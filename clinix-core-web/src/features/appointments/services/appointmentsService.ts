import type {
  Appointment,
  AppointmentListFilter,
  AppointmentListPage,
  AvailableSlotListPage,
  CreateAppointmentInput,
  MedicSummaryListPage,
  RescheduleAppointmentInput,
} from '../types/appointments.types'

/**
 * One method per `clinix-core-server` turnos endpoint this feature needs
 * (`AppointmentsController`, `MedicAvailableSlotsController`, and the médicos-by-specialty
 * endpoint). `HttpAppointmentsService` is the real `fetch`-based implementation; any future
 * alternative implementation satisfies this exact same interface, so swapping one for the other
 * is a one-line change in `services/index.ts` - no hook or component changes.
 *
 * Every method takes the acting user's `accessToken` explicitly, same convention as
 * `PatientsService`/`SpecialtiesService`.
 */
export interface AppointmentsService {
  /** Lists médicos that have the given specialty enabled, paginated - feeds the booking form's
   * médico picker (and the appointment list filter's médico picker) once a specialty is chosen. */
  listMedicsBySpecialty(
    specialtyId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<MedicSummaryListPage>

  /** Lists a médico's calculated available start times for one specialty/date, paginated. */
  listAvailableSlots(
    medicId: string,
    specialtyId: string,
    date: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<AvailableSlotListPage>

  /** Books a new appointment. Which acting role is actually allowed depends on the current
   * institution mode - see `appointmentAccessRules.ts`. */
  createAppointment(input: CreateAppointmentInput, accessToken: string): Promise<Appointment>

  /** Lists appointments, paginated - as an agenda (earliest first) when `from`/`to` is set, most
   * recently created first otherwise. Role-scoped server-side - see `AppointmentListFilter`'s own
   * doc comment. */
  listAppointments(
    filter: AppointmentListFilter,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<AppointmentListPage>

  /** Cancels an existing, not-yet-cancelled appointment. */
  cancelAppointment(appointmentId: string, accessToken: string): Promise<Appointment>

  /** Moves an existing, not-yet-cancelled appointment to a new date/time. */
  rescheduleAppointment(
    appointmentId: string,
    input: RescheduleAppointmentInput,
    accessToken: string,
  ): Promise<Appointment>
}
