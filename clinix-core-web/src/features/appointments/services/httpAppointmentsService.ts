import { apiRequest } from '../../../shared/api/httpClient'
import type {
  Appointment,
  AppointmentListFilter,
  AppointmentListPage,
  AppointmentResponseDto,
  AvailableSlotListPage,
  CreateAppointmentInput,
  MedicSummaryListPage,
  PagedAppointmentResponseDto,
  PagedAvailableSlotResponseDto,
  PagedMedicSummaryResponseDto,
  RescheduleAppointmentInput,
} from '../types/appointments.types'
import {
  buildAppointmentListQueryParams,
  mapAppointmentListResponseToPage,
  mapAppointmentResponseToAppointment,
  mapAvailableSlotListResponseToPage,
  mapCreateAppointmentInputToRequest,
  mapMedicSummaryListResponseToPage,
  mapRescheduleAppointmentInputToRequest,
} from './appointmentsMapper'
import type { AppointmentsService } from './appointmentsService'

const APPOINTMENTS_PATH = '/api/v1/appointments'

function buildMedicsBySpecialtyPath(specialtyId: string): string {
  return `/api/v1/specialties/${specialtyId}/medics`
}

function buildAvailableSlotsPath(medicId: string): string {
  return `/api/v1/medics/${medicId}/available-slots`
}

function buildCancelPath(appointmentId: string): string {
  return `${APPOINTMENTS_PATH}/${appointmentId}/cancel`
}

function buildReschedulePath(appointmentId: string): string {
  return `${APPOINTMENTS_PATH}/${appointmentId}/reschedule`
}

/**
 * Real implementation of {@link AppointmentsService} - calls clinix-core-server's documented
 * turnos endpoints through the shared API client, which already normalizes any non-2xx response
 * (permission denial, validation failure, not-found, conflict) into an `AppError`.
 */
export class HttpAppointmentsService implements AppointmentsService {
  async listMedicsBySpecialty(
    specialtyId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<MedicSummaryListPage> {
    const queryString = new URLSearchParams({ page: String(page), page_size: String(pageSize) }).toString()
    const response = await apiRequest<PagedMedicSummaryResponseDto>({
      method: 'GET',
      path: `${buildMedicsBySpecialtyPath(specialtyId)}?${queryString}`,
      accessToken,
    })
    return mapMedicSummaryListResponseToPage(response)
  }

  async listAvailableSlots(
    medicId: string,
    specialtyId: string,
    date: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<AvailableSlotListPage> {
    const queryString = new URLSearchParams({
      specialty_id: specialtyId,
      date,
      page: String(page),
      page_size: String(pageSize),
    }).toString()
    const response = await apiRequest<PagedAvailableSlotResponseDto>({
      method: 'GET',
      path: `${buildAvailableSlotsPath(medicId)}?${queryString}`,
      accessToken,
    })
    return mapAvailableSlotListResponseToPage(response)
  }

  async createAppointment(input: CreateAppointmentInput, accessToken: string): Promise<Appointment> {
    const response = await apiRequest<AppointmentResponseDto>({
      method: 'POST',
      path: APPOINTMENTS_PATH,
      body: mapCreateAppointmentInputToRequest(input),
      accessToken,
    })
    return mapAppointmentResponseToAppointment(response)
  }

  async listAppointments(
    filter: AppointmentListFilter,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<AppointmentListPage> {
    const queryString = buildAppointmentListQueryParams(filter, page, pageSize).toString()
    const response = await apiRequest<PagedAppointmentResponseDto>({
      method: 'GET',
      path: `${APPOINTMENTS_PATH}?${queryString}`,
      accessToken,
    })
    return mapAppointmentListResponseToPage(response)
  }

  async cancelAppointment(appointmentId: string, accessToken: string): Promise<Appointment> {
    const response = await apiRequest<AppointmentResponseDto>({
      method: 'PUT',
      path: buildCancelPath(appointmentId),
      accessToken,
    })
    return mapAppointmentResponseToAppointment(response)
  }

  async rescheduleAppointment(
    appointmentId: string,
    input: RescheduleAppointmentInput,
    accessToken: string,
  ): Promise<Appointment> {
    const response = await apiRequest<AppointmentResponseDto>({
      method: 'PUT',
      path: buildReschedulePath(appointmentId),
      body: mapRescheduleAppointmentInputToRequest(input),
      accessToken,
    })
    return mapAppointmentResponseToAppointment(response)
  }
}
