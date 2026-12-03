import { apiRequest } from '../../../shared/api/httpClient'
import type {
  AppointmentResponseDto,
  CorridorQueue,
  CorridorQueueResponseDto,
  MedicQueue,
  MedicQueueResponseDto,
  QueueAppointment,
} from '../types/queue.types'
import {
  mapAppointmentResponseToQueueAppointment,
  mapCorridorQueueResponseToCorridorQueue,
  mapMedicQueueResponseToMedicQueue,
} from './queueMapper'
import type { QueueService } from './queueService'

function buildMedicQueuePath(medicId: string): string {
  return `/api/v1/medics/${encodeURIComponent(medicId)}/queue`
}

/** Real implementation of {@link QueueService} over clinix-core-server's documented endpoints,
 * through the shared API client (which normalizes any non-2xx response into an `AppError`). */
export class HttpQueueService implements QueueService {
  async getCorridorQueue(corridorId: string, accessToken: string): Promise<CorridorQueue> {
    const response = await apiRequest<CorridorQueueResponseDto>({
      method: 'GET',
      path: `/api/v1/corridors/${encodeURIComponent(corridorId)}/queue`,
      accessToken,
    })
    return mapCorridorQueueResponseToCorridorQueue(response)
  }

  async getMedicQueue(medicId: string, accessToken: string): Promise<MedicQueue> {
    const response = await apiRequest<MedicQueueResponseDto>({
      method: 'GET',
      path: buildMedicQueuePath(medicId),
      accessToken,
    })
    return mapMedicQueueResponseToMedicQueue(response)
  }

  async callNextPatient(medicId: string, accessToken: string): Promise<QueueAppointment> {
    const response = await apiRequest<AppointmentResponseDto>({
      method: 'POST',
      path: `${buildMedicQueuePath(medicId)}/call-next`,
      accessToken,
    })
    return mapAppointmentResponseToQueueAppointment(response)
  }

  async completeAppointment(appointmentId: string, accessToken: string): Promise<QueueAppointment> {
    const response = await apiRequest<AppointmentResponseDto>({
      method: 'POST',
      path: `/api/v1/appointments/${encodeURIComponent(appointmentId)}/complete`,
      accessToken,
    })
    return mapAppointmentResponseToQueueAppointment(response)
  }
}
