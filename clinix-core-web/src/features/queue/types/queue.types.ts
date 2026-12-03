import type { components } from '../../../shared/api/generated-types'

/**
 * Wire-format DTOs for the waiting-room queue endpoints (`CorridorQueueController`,
 * `MedicQueueController`, call-next/complete) - sourced from the generated OpenAPI schema
 * (`shared/api/generated-types.ts`), never hand-written.
 */
export type MedicQueueResponseDto = components['schemas']['MedicQueueResponse']
export type CorridorQueueResponseDto = components['schemas']['CorridorQueueResponse']
export type CurrentPatientResponseDto = components['schemas']['CurrentPatientResponse']
export type WaitingPatientResponseDto = components['schemas']['WaitingPatientResponse']
export type AppointmentResponseDto = components['schemas']['AppointmentResponse']

/** `QueueNotification.EventType`, serialized snake_case by the hub's JSON protocol. */
export type QueueEventTypeDto = 'patient_called' | 'appointment_completed'

/**
 * The `ReceiveQueueUpdate` SignalR push payload. Hand-written: a hub message isn't part of the
 * REST OpenAPI document, so there's no generated schema for it. Mirrors clinix-core-server's
 * `ClinixCore.Domain.Queue.QueueNotification` record exactly, serialized with the same
 * snake_case naming policy as every REST body.
 */
export interface QueueUpdateDto {
  event_type: QueueEventTypeDto
  appointment_id: string
  medic_id: string
  medic_full_name: string
  patient_id: string
  patient_full_name: string
  consulting_room_number: number
}

/** The patient a médico is attending right now. */
export interface CurrentPatient {
  appointmentId: string
  patientId: string
  patientFullName: string
}

/** A patient still waiting for their turno today. */
export interface WaitingPatient {
  appointmentId: string
  patientId: string
  patientFullName: string
  /** `HH:mm:ss` - the turno's start time. */
  startTime: string
}

/** One médico's state for today: who they're attending and who's still waiting, in turno order. */
export interface MedicQueue {
  medicId: string
  medicFirstName: string
  medicLastName: string
  /** `null` when the médico has no consulting room number assigned. */
  consultingRoomNumber: number | null
  currentPatient: CurrentPatient | null
  waitingQueue: WaitingPatient[]
}

/** A corridor's waiting-room state: every médico assigned to it. */
export interface CorridorQueue {
  corridorId: string
  medics: MedicQueue[]
}

export type QueueEventType = 'patientCalled' | 'appointmentCompleted'

/** A real-time queue change pushed by the hub. */
export interface QueueUpdate {
  eventType: QueueEventType
  appointmentId: string
  medicId: string
  medicFullName: string
  patientId: string
  patientFullName: string
  consultingRoomNumber: number
}

/** The appointment a call-next/complete action moved - only what the attention screen's success
 * feedback needs. */
export interface QueueAppointment {
  appointmentId: string
  patientId: string
  patientFullName: string
  startTime: string
}
