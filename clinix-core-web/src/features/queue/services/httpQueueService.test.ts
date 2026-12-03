import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { HttpQueueService } from './httpQueueService'
import { APPOINTMENT_NOT_IN_PROGRESS_CODE, MEDIC_ALREADY_ATTENDING_CODE, NO_APPOINTMENT_WAITING_CODE } from './queueErrorCodes'

const CORRIDOR_ID = '11111111-1111-1111-1111-111111111111'
const MEDIC_ID = '22222222-2222-2222-2222-222222222222'
const APPOINTMENT_ID = '33333333-3333-3333-3333-333333333333'
const PATIENT_ID = '44444444-4444-4444-4444-444444444444'
const ACCESS_TOKEN = 'fake-access-token'

const MEDIC_QUEUE_DTO = {
  medic_id: MEDIC_ID,
  medic_first_name: 'Grace',
  medic_last_name: 'Hopper',
  consulting_room_number: 12,
  current_patient: { appointment_id: APPOINTMENT_ID, patient_id: PATIENT_ID, patient_full_name: 'Ada Lovelace' },
  waiting_queue: [
    { appointment_id: 'appointment-2', patient_id: 'patient-2', patient_full_name: 'Alan Turing', start_time: '09:30:00' },
  ],
}

const APPOINTMENT_DTO = {
  appointment_id: APPOINTMENT_ID,
  patient_id: PATIENT_ID,
  patient_full_name: 'Ada Lovelace',
  medic_id: MEDIC_ID,
  medic_first_name: 'Grace',
  medic_last_name: 'Hopper',
  specialty_id: 'specialty-1',
  specialty_name: 'Clínica',
  date: '2026-12-03',
  start_time: '09:00:00',
  end_time: '09:30:00',
  status: 'in_progress',
}

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpQueueService', () => {
  describe('getCorridorQueue', () => {
    describe('given a corridor with one attending médico and one without a room or patient', () => {
      it('then it maps every médico, keeping missing values as null', async () => {
        // Given
        let capturedAuthHeader: string | null = null
        server.use(
          http.get(`${API_BASE_URL}/api/v1/corridors/${CORRIDOR_ID}/queue`, ({ request }) => {
            capturedAuthHeader = request.headers.get('Authorization')
            return HttpResponse.json({
              corridor_id: CORRIDOR_ID,
              medics: [
                MEDIC_QUEUE_DTO,
                {
                  medic_id: 'medic-2',
                  medic_first_name: 'Alan',
                  medic_last_name: 'Kay',
                  consulting_room_number: null,
                  current_patient: null,
                  waiting_queue: [],
                },
              ],
            })
          }),
        )
        const service = new HttpQueueService()

        // When
        const queue = await service.getCorridorQueue(CORRIDOR_ID, ACCESS_TOKEN)

        // Then
        expect(capturedAuthHeader).toBe(`Bearer ${ACCESS_TOKEN}`)
        expect(queue).toEqual({
          corridorId: CORRIDOR_ID,
          medics: [
            {
              medicId: MEDIC_ID,
              medicFirstName: 'Grace',
              medicLastName: 'Hopper',
              consultingRoomNumber: 12,
              currentPatient: { appointmentId: APPOINTMENT_ID, patientId: PATIENT_ID, patientFullName: 'Ada Lovelace' },
              waitingQueue: [
                { appointmentId: 'appointment-2', patientId: 'patient-2', patientFullName: 'Alan Turing', startTime: '09:30:00' },
              ],
            },
            {
              medicId: 'medic-2',
              medicFirstName: 'Alan',
              medicLastName: 'Kay',
              consultingRoomNumber: null,
              currentPatient: null,
              waitingQueue: [],
            },
          ],
        })
      })
    })
  })

  describe('getMedicQueue', () => {
    describe('given the médico own queue', () => {
      it('then it reads it from the médico queue endpoint', async () => {
        // Given
        server.use(http.get(`${API_BASE_URL}/api/v1/medics/${MEDIC_ID}/queue`, () => HttpResponse.json(MEDIC_QUEUE_DTO)))
        const service = new HttpQueueService()

        // When
        const queue = await service.getMedicQueue(MEDIC_ID, ACCESS_TOKEN)

        // Then
        expect(queue.currentPatient?.patientFullName).toBe('Ada Lovelace')
        expect(queue.consultingRoomNumber).toBe(12)
      })
    })
  })

  describe('callNextPatient', () => {
    describe('given the backend returns 200 with the called appointment', () => {
      it('then it maps the appointment', async () => {
        // Given
        server.use(
          http.post(`${API_BASE_URL}/api/v1/medics/${MEDIC_ID}/queue/call-next`, () => HttpResponse.json(APPOINTMENT_DTO)),
        )
        const service = new HttpQueueService()

        // When
        const appointment = await service.callNextPatient(MEDIC_ID, ACCESS_TOKEN)

        // Then
        expect(appointment).toEqual({
          appointmentId: APPOINTMENT_ID,
          patientId: PATIENT_ID,
          patientFullName: 'Ada Lovelace',
          startTime: '09:00:00',
        })
      })
    })

    describe.each([
      [409, MEDIC_ALREADY_ATTENDING_CODE],
      [404, NO_APPOINTMENT_WAITING_CODE],
    ])('given the backend returns %i %s', (status, code) => {
      it('then it rejects with that exact AppError code', async () => {
        // Given
        server.use(
          http.post(`${API_BASE_URL}/api/v1/medics/${MEDIC_ID}/queue/call-next`, () =>
            HttpResponse.json({ title: 'Rejected.', status, code }, { status }),
          ),
        )
        const service = new HttpQueueService()

        // When
        const result = await service.callNextPatient(MEDIC_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result) && result.code).toBe(code)
      })
    })
  })

  describe('completeAppointment', () => {
    describe('given the backend returns 409 APPOINTMENT_NOT_IN_PROGRESS', () => {
      it('then it rejects with that exact AppError code', async () => {
        // Given
        server.use(
          http.post(`${API_BASE_URL}/api/v1/appointments/${APPOINTMENT_ID}/complete`, () =>
            HttpResponse.json(
              { title: 'Conflict.', status: 409, code: APPOINTMENT_NOT_IN_PROGRESS_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpQueueService()

        // When
        const result = await service.completeAppointment(APPOINTMENT_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result) && result.code).toBe(APPOINTMENT_NOT_IN_PROGRESS_CODE)
      })
    })
  })
})
