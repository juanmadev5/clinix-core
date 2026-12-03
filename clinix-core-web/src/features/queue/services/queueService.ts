import type { CorridorQueue, MedicQueue, QueueAppointment } from '../types/queue.types'

/**
 * One method per clinix-core-server waiting-room queue endpoint this feature needs.
 * `HttpQueueService` is the real implementation; swapping it is a one-line change in
 * `services/index.ts`. Every method takes the acting user's `accessToken` explicitly.
 */
export interface QueueService {
  /** A corridor's current state - every assigned médico with their room, current and waiting
   * patients. `display`/`medic`/`special`/`reception`. */
  getCorridorQueue(corridorId: string, accessToken: string): Promise<CorridorQueue>
  /** The acting médico's own state for today - `medicId` must be their own id. */
  getMedicQueue(medicId: string, accessToken: string): Promise<MedicQueue>
  /** Calls the médico's next waiting patient in, strictly in turno order. */
  callNextPatient(medicId: string, accessToken: string): Promise<QueueAppointment>
  /** Marks an in-progress consultation as finished. */
  completeAppointment(appointmentId: string, accessToken: string): Promise<QueueAppointment>
}
