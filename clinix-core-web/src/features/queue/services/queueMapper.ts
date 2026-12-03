import { toOpenApiInteger } from '../../../shared/api/openApiInteger'
import type {
  AppointmentResponseDto,
  CorridorQueue,
  CorridorQueueResponseDto,
  MedicQueue,
  MedicQueueResponseDto,
  QueueAppointment,
  QueueEventType,
  QueueEventTypeDto,
  QueueUpdate,
  QueueUpdateDto,
} from '../types/queue.types'

const QUEUE_EVENT_TYPES: Record<QueueEventTypeDto, QueueEventType> = {
  patient_called: 'patientCalled',
  appointment_completed: 'appointmentCompleted',
}

export function mapMedicQueueResponseToMedicQueue(response: MedicQueueResponseDto): MedicQueue {
  return {
    medicId: response.medic_id,
    medicFirstName: response.medic_first_name,
    medicLastName: response.medic_last_name,
    consultingRoomNumber:
      response.consulting_room_number === null ? null : toOpenApiInteger(response.consulting_room_number),
    currentPatient: response.current_patient
      ? {
          appointmentId: response.current_patient.appointment_id,
          patientId: response.current_patient.patient_id,
          patientFullName: response.current_patient.patient_full_name,
        }
      : null,
    waitingQueue: response.waiting_queue.map((waitingPatient) => ({
      appointmentId: waitingPatient.appointment_id,
      patientId: waitingPatient.patient_id,
      patientFullName: waitingPatient.patient_full_name,
      startTime: waitingPatient.start_time,
    })),
  }
}

export function mapCorridorQueueResponseToCorridorQueue(response: CorridorQueueResponseDto): CorridorQueue {
  return {
    corridorId: response.corridor_id,
    medics: response.medics.map(mapMedicQueueResponseToMedicQueue),
  }
}

export function mapAppointmentResponseToQueueAppointment(response: AppointmentResponseDto): QueueAppointment {
  return {
    appointmentId: response.appointment_id,
    patientId: response.patient_id,
    patientFullName: response.patient_full_name,
    startTime: response.start_time,
  }
}

/** Returns `null` for an `event_type` this client doesn't know - a newer server's event is ignored
 * rather than misread. */
export function mapQueueUpdateDtoToQueueUpdate(payload: QueueUpdateDto): QueueUpdate | null {
  const eventType = QUEUE_EVENT_TYPES[payload.event_type] as QueueEventType | undefined
  if (!eventType) {
    return null
  }
  return {
    eventType,
    appointmentId: payload.appointment_id,
    medicId: payload.medic_id,
    medicFullName: payload.medic_full_name,
    patientId: payload.patient_id,
    patientFullName: payload.patient_full_name,
    consultingRoomNumber: payload.consulting_room_number,
  }
}
