import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { HttpAppointmentsService } from './httpAppointmentsService'
import {
  APPOINTMENT_ALREADY_CANCELLED_CODE,
  APPOINTMENT_SLOT_UNAVAILABLE_CODE,
} from './appointmentErrorCodes'

const APPOINTMENT_ID = '11111111-1111-1111-1111-111111111111'
const PATIENT_ID = '22222222-2222-2222-2222-222222222222'
const MEDIC_ID = '33333333-3333-3333-3333-333333333333'
const SPECIALTY_ID = '44444444-4444-4444-4444-444444444444'
const ACCESS_TOKEN = 'fake-access-token'
const APPOINTMENTS_URL = `${API_BASE_URL}/api/v1/appointments`

const APPOINTMENT_RESPONSE_DTO = {
  appointment_id: APPOINTMENT_ID,
  patient_id: PATIENT_ID,
  patient_full_name: 'Ada Lovelace',
  medic_id: MEDIC_ID,
  medic_first_name: 'Grace',
  medic_last_name: 'Hopper',
  specialty_id: SPECIALTY_ID,
  specialty_name: 'Cardiología',
  date: '2026-03-10',
  start_time: '09:00:00',
  end_time: '09:30:00',
  status: 'scheduled' as const,
}

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpAppointmentsService', () => {
  describe('createAppointment', () => {
    describe('given the backend returns 201 with the booked appointment', () => {
      it('then it sends the mapped request body and resolves with the appointment mapped to camelCase', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.post(APPOINTMENTS_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json(APPOINTMENT_RESPONSE_DTO, { status: 201 })
          }),
        )
        const service = new HttpAppointmentsService()

        // When
        const appointment = await service.createAppointment(
          { patientId: PATIENT_ID, medicId: MEDIC_ID, specialtyId: SPECIALTY_ID, date: '2026-03-10', startTime: '09:00:00' },
          ACCESS_TOKEN,
        )

        // Then
        expect(capturedBody).toEqual({
          patient_id: PATIENT_ID,
          medic_id: MEDIC_ID,
          specialty_id: SPECIALTY_ID,
          date: '2026-03-10',
          start_time: '09:00:00',
        })
        expect(appointment).toEqual({
          id: APPOINTMENT_ID,
          patientId: PATIENT_ID,
          patientFullName: 'Ada Lovelace',
          medicId: MEDIC_ID,
          medicFirstName: 'Grace',
          medicLastName: 'Hopper',
          specialtyId: SPECIALTY_ID,
          specialtyName: 'Cardiología',
          date: '2026-03-10',
          startTime: '09:00:00',
          endTime: '09:30:00',
          status: 'scheduled',
        })
      })
    })

    describe('given the backend returns 409 APPOINTMENT_SLOT_UNAVAILABLE', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(APPOINTMENTS_URL, () =>
            HttpResponse.json(
              { title: 'Slot no longer available.', status: 409, code: APPOINTMENT_SLOT_UNAVAILABLE_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpAppointmentsService()

        // When
        const result = await service
          .createAppointment(
            { patientId: PATIENT_ID, medicId: MEDIC_ID, specialtyId: SPECIALTY_ID, date: '2026-03-10', startTime: '09:00:00' },
            ACCESS_TOKEN,
          )
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(APPOINTMENT_SLOT_UNAVAILABLE_CODE)
        }
      })
    })
  })

  describe('listAppointments', () => {
    describe('given a médico filter and a date range', () => {
      it('then it sends every provided filter as a query param and maps the paginated response', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(APPOINTMENTS_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({
              items: [APPOINTMENT_RESPONSE_DTO],
              page: 1,
              page_size: 20,
              can_manage_appointments: true,
              total_count: 1,
              total_pages: 1,
            })
          }),
        )
        const service = new HttpAppointmentsService()

        // When
        const result = await service.listAppointments(
          { medicId: MEDIC_ID, status: 'inProgress', from: '2026-03-01', to: '2026-03-31' },
          1,
          20,
          ACCESS_TOKEN,
        )

        // Then
        expect(result.canManageAppointments).toBe(true)
        expect(capturedSearchParams?.get('medic_id')).toBe(MEDIC_ID)
        expect(capturedSearchParams?.get('status')).toBe('in_progress')
        expect(capturedSearchParams?.get('from')).toBe('2026-03-01')
        expect(capturedSearchParams?.get('to')).toBe('2026-03-31')
        expect(result.items).toEqual([
          {
            id: APPOINTMENT_ID,
            patientId: PATIENT_ID,
            patientFullName: 'Ada Lovelace',
            medicId: MEDIC_ID,
            medicFirstName: 'Grace',
            medicLastName: 'Hopper',
            specialtyId: SPECIALTY_ID,
            specialtyName: 'Cardiología',
            date: '2026-03-10',
            startTime: '09:00:00',
            endTime: '09:30:00',
            status: 'scheduled',
          },
        ])
      })
    })

    describe('given no filter is set', () => {
      it('then it omits every optional filter query param', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(APPOINTMENTS_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({ items: [], page: 1, page_size: 20, total_count: 0, total_pages: 0 })
          }),
        )
        const service = new HttpAppointmentsService()

        // When
        await service.listAppointments({}, 1, 20, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.has('medic_id')).toBe(false)
        expect(capturedSearchParams?.has('from')).toBe(false)
        expect(capturedSearchParams?.has('to')).toBe(false)
      })
    })
  })

  describe('listMedicsBySpecialty', () => {
    describe('given the backend returns médicos for the specialty', () => {
      it('then it maps each one to camelCase', async () => {
        // Given
        const url = `${API_BASE_URL}/api/v1/specialties/${SPECIALTY_ID}/medics`
        server.use(
          http.get(url, () =>
            HttpResponse.json({
              items: [{ medic_id: MEDIC_ID, first_name: 'Ada', last_name: 'Lovelace' }],
              page: 1,
              page_size: 100,
              total_count: 1,
              total_pages: 1,
            }),
          ),
        )
        const service = new HttpAppointmentsService()

        // When
        const result = await service.listMedicsBySpecialty(SPECIALTY_ID, 1, 100, ACCESS_TOKEN)

        // Then
        expect(result.items).toEqual([{ id: MEDIC_ID, firstName: 'Ada', lastName: 'Lovelace' }])
      })
    })
  })

  describe('listAvailableSlots', () => {
    describe('given the backend returns a page of start times', () => {
      it('then it sends specialty_id/date as query params and resolves with the raw time strings', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        const url = `${API_BASE_URL}/api/v1/medics/${MEDIC_ID}/available-slots`
        server.use(
          http.get(url, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({
              items: ['09:00:00', '09:30:00'],
              page: 1,
              page_size: 100,
              total_count: 2,
              total_pages: 1,
            })
          }),
        )
        const service = new HttpAppointmentsService()

        // When
        const result = await service.listAvailableSlots(MEDIC_ID, SPECIALTY_ID, '2026-03-10', 1, 100, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.get('specialty_id')).toBe(SPECIALTY_ID)
        expect(capturedSearchParams?.get('date')).toBe('2026-03-10')
        expect(result.items).toEqual(['09:00:00', '09:30:00'])
      })
    })
  })

  describe('cancelAppointment', () => {
    describe('given the backend returns 200 with the cancelled appointment', () => {
      it('then it resolves with the appointment mapped to camelCase, status cancelled', async () => {
        // Given
        const url = `${APPOINTMENTS_URL}/${APPOINTMENT_ID}/cancel`
        server.use(
          http.put(url, () => HttpResponse.json({ ...APPOINTMENT_RESPONSE_DTO, status: 'cancelled' })),
        )
        const service = new HttpAppointmentsService()

        // When
        const appointment = await service.cancelAppointment(APPOINTMENT_ID, ACCESS_TOKEN)

        // Then
        expect(appointment.status).toBe('cancelled')
      })
    })

    describe('given the backend returns 409 APPOINTMENT_ALREADY_CANCELLED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        const url = `${APPOINTMENTS_URL}/${APPOINTMENT_ID}/cancel`
        server.use(
          http.put(url, () =>
            HttpResponse.json(
              { title: 'Already cancelled.', status: 409, code: APPOINTMENT_ALREADY_CANCELLED_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpAppointmentsService()

        // When
        const result = await service.cancelAppointment(APPOINTMENT_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(APPOINTMENT_ALREADY_CANCELLED_CODE)
        }
      })
    })
  })

  describe('rescheduleAppointment', () => {
    describe('given the backend returns 200 with the rescheduled appointment', () => {
      it('then it sends the mapped request body and resolves with the appointment mapped to camelCase', async () => {
        // Given
        let capturedBody: unknown
        const url = `${APPOINTMENTS_URL}/${APPOINTMENT_ID}/reschedule`
        server.use(
          http.put(url, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json({ ...APPOINTMENT_RESPONSE_DTO, date: '2026-03-15', start_time: '10:00:00' })
          }),
        )
        const service = new HttpAppointmentsService()

        // When
        const appointment = await service.rescheduleAppointment(
          APPOINTMENT_ID,
          { date: '2026-03-15', startTime: '10:00:00' },
          ACCESS_TOKEN,
        )

        // Then
        expect(capturedBody).toEqual({ date: '2026-03-15', start_time: '10:00:00' })
        expect(appointment.date).toBe('2026-03-15')
        expect(appointment.startTime).toBe('10:00:00')
      })
    })
  })
})
