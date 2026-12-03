import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import type {
  Appointment,
  AppointmentListFilter,
  AppointmentResponseDto,
  AppointmentStatus,
  AppointmentStatusDto,
  AvailableSlot,
  CreateAppointmentInput,
  CreateAppointmentRequestDto,
  MedicSummary,
  MedicSummaryResponseDto,
  PagedAppointmentResponseDto,
  PagedAvailableSlotResponseDto,
  PagedMedicSummaryResponseDto,
  RescheduleAppointmentInput,
  RescheduleAppointmentRequestDto,
} from '../types/appointments.types'

/** The wire enum's only name mismatch against the view model is `in_progress` -> `inProgress` -
 * every other value is identical, so this is a lookup table rather than a per-case transform
 * function. */
const STATUS_DTO_TO_VIEW_MODEL: Record<NonNullable<AppointmentStatusDto>, AppointmentStatus> = {
  scheduled: 'scheduled',
  cancelled: 'cancelled',
  in_progress: 'inProgress',
  completed: 'completed',
}

const STATUS_VIEW_MODEL_TO_DTO: Record<AppointmentStatus, NonNullable<AppointmentStatusDto>> = {
  scheduled: 'scheduled',
  cancelled: 'cancelled',
  inProgress: 'in_progress',
  completed: 'completed',
}

export function mapCreateAppointmentInputToRequest(input: CreateAppointmentInput): CreateAppointmentRequestDto {
  return {
    patient_id: input.patientId,
    medic_id: input.medicId,
    specialty_id: input.specialtyId,
    date: input.date,
    start_time: input.startTime,
  }
}

export function mapRescheduleAppointmentInputToRequest(
  input: RescheduleAppointmentInput,
): RescheduleAppointmentRequestDto {
  return {
    date: input.date,
    start_time: input.startTime,
  }
}

export function mapAppointmentResponseToAppointment(response: AppointmentResponseDto): Appointment {
  return {
    id: response.appointment_id,
    patientId: response.patient_id,
    patientFullName: response.patient_full_name,
    medicId: response.medic_id,
    medicFirstName: response.medic_first_name,
    medicLastName: response.medic_last_name,
    specialtyId: response.specialty_id,
    specialtyName: response.specialty_name,
    date: response.date,
    startTime: response.start_time,
    endTime: response.end_time,
    status: STATUS_DTO_TO_VIEW_MODEL[response.status],
  }
}

export function mapAppointmentListResponseToPage(response: PagedAppointmentResponseDto) {
  return { ...mapPagedResponse(response, mapAppointmentResponseToAppointment), canManageAppointments: response.can_manage_appointments === true }
}

export function mapMedicSummaryResponseToMedicSummary(response: MedicSummaryResponseDto): MedicSummary {
  return {
    id: response.medic_id,
    firstName: response.first_name,
    lastName: response.last_name,
  }
}

export function mapMedicSummaryListResponseToPage(response: PagedMedicSummaryResponseDto) {
  return mapPagedResponse(response, mapMedicSummaryResponseToMedicSummary)
}

function identity(slot: string): AvailableSlot {
  return slot
}

export function mapAvailableSlotListResponseToPage(response: PagedAvailableSlotResponseDto) {
  return mapPagedResponse(response, identity)
}

/** Builds the appointment-listing query string, omitting any filter the caller didn't set rather
 * than sending an empty value the backend would have to special-case. */
export function buildAppointmentListQueryParams(
  filter: AppointmentListFilter,
  page: number,
  pageSize: number,
): URLSearchParams {
  const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
  if (filter.medicId) {
    params.set('medic_id', filter.medicId)
  }
  if (filter.status) {
    params.set('status', STATUS_VIEW_MODEL_TO_DTO[filter.status])
  }
  if (filter.from) {
    params.set('from', filter.from)
  }
  if (filter.to) {
    params.set('to', filter.to)
  }
  return params
}
