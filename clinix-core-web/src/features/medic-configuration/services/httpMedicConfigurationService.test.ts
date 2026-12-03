import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { HttpMedicConfigurationService } from './httpMedicConfigurationService'
import {
  MEDIC_CONFIGURATION_NOT_ALLOWED_CODE,
  MEDIC_NOT_FOUND_CODE,
  SCHEDULE_BLOCK_OVERLAP_CODE,
  UNKNOWN_SPECIALTY_CODE,
} from './medicConfigurationErrorCodes'

const MEDIC_ID = '33333333-3333-3333-3333-333333333333'
const SPECIALTY_ID = '44444444-4444-4444-4444-444444444444'
const SCHEDULE_URL = `${API_BASE_URL}/api/v1/medics/${MEDIC_ID}/schedule`
const SPECIALTIES_URL = `${API_BASE_URL}/api/v1/medics/${MEDIC_ID}/specialties`
const CONSULTING_ROOM_NUMBER_URL = `${API_BASE_URL}/api/v1/medics/${MEDIC_ID}/consulting-room-number`
const ACCESS_TOKEN = 'fake-access-token'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpMedicConfigurationService', () => {
  describe('getSchedule', () => {
    describe('given the backend returns the médico schedule', () => {
      it('then it resolves with the blocks mapped from snake_case to camelCase', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(SCHEDULE_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({
              items: [
                { block_id: 'block-1', day_of_week: 'monday', start_time: '09:00:00', end_time: '13:00:00' },
              ],
              page: 1,
              page_size: 100,
              total_count: 1,
              total_pages: 1,
            })
          }),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const blocks = await service.getSchedule(MEDIC_ID, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.get('page_size')).toBe('100')
        expect(blocks).toEqual([{ id: 'block-1', dayOfWeek: 'monday', startTime: '09:00:00', endTime: '13:00:00' }])
      })
    })

    describe('given the backend returns 404 MEDIC_NOT_FOUND', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.get(SCHEDULE_URL, () =>
            HttpResponse.json({ title: 'Not found.', status: 404, code: MEDIC_NOT_FOUND_CODE }, { status: 404 }),
          ),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const result = await service.getSchedule(MEDIC_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(MEDIC_NOT_FOUND_CODE)
        }
      })
    })
  })

  describe('replaceSchedule', () => {
    describe('given valid, non-overlapping blocks', () => {
      it('then it sends the full-replace request body and resolves with the stored blocks', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.put(SCHEDULE_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json([
              { block_id: 'block-1', day_of_week: 'monday', start_time: '09:00:00', end_time: '13:00:00' },
            ])
          }),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const result = await service.replaceSchedule(
          MEDIC_ID,
          [{ dayOfWeek: 'monday', startTime: '09:00:00', endTime: '13:00:00' }],
          ACCESS_TOKEN,
        )

        // Then
        expect(capturedBody).toEqual({
          blocks: [{ day_of_week: 'monday', start_time: '09:00:00', end_time: '13:00:00' }],
        })
        expect(result).toEqual([{ id: 'block-1', dayOfWeek: 'monday', startTime: '09:00:00', endTime: '13:00:00' }])
      })
    })

    describe('given the backend returns 400 SCHEDULE_BLOCK_OVERLAP', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.put(SCHEDULE_URL, () =>
            HttpResponse.json({ title: 'Overlap.', status: 400, code: SCHEDULE_BLOCK_OVERLAP_CODE }, { status: 400 }),
          ),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const result = await service.replaceSchedule(MEDIC_ID, [], ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(SCHEDULE_BLOCK_OVERLAP_CODE)
        }
      })
    })

    describe('given the backend returns 403 MEDIC_CONFIGURATION_NOT_ALLOWED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.put(SCHEDULE_URL, () =>
            HttpResponse.json(
              { title: 'Not allowed.', status: 403, code: MEDIC_CONFIGURATION_NOT_ALLOWED_CODE },
              { status: 403 },
            ),
          ),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const result = await service.replaceSchedule(MEDIC_ID, [], ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(MEDIC_CONFIGURATION_NOT_ALLOWED_CODE)
        }
      })
    })
  })

  describe('getSpecialtyEnablements', () => {
    describe('given the backend returns the médico specialty enablements', () => {
      it('then it resolves with the enablements mapped from snake_case to camelCase', async () => {
        // Given
        server.use(
          http.get(SPECIALTIES_URL, () =>
            HttpResponse.json({
              items: [{ specialty_id: SPECIALTY_ID, specialty_name: 'Cardiología', consultation_duration_minutes: 30 }],
              page: 1,
              page_size: 100,
              total_count: 1,
              total_pages: 1,
            }),
          ),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const enablements = await service.getSpecialtyEnablements(MEDIC_ID, ACCESS_TOKEN)

        // Then
        expect(enablements).toEqual([
          { specialtyId: SPECIALTY_ID, specialtyName: 'Cardiología', consultationDurationMinutes: 30 },
        ])
      })
    })
  })

  describe('replaceSpecialtyEnablements', () => {
    describe('given a valid set of enablements', () => {
      it('then it sends the full-replace request body and resolves with the stored enablements', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.put(SPECIALTIES_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json([
              { specialty_id: SPECIALTY_ID, specialty_name: 'Cardiología', consultation_duration_minutes: 30 },
            ])
          }),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const result = await service.replaceSpecialtyEnablements(
          MEDIC_ID,
          [{ specialtyId: SPECIALTY_ID, consultationDurationMinutes: 30 }],
          ACCESS_TOKEN,
        )

        // Then
        expect(capturedBody).toEqual({
          specialties: [{ specialty_id: SPECIALTY_ID, consultation_duration_minutes: 30 }],
        })
        expect(result).toEqual([
          { specialtyId: SPECIALTY_ID, specialtyName: 'Cardiología', consultationDurationMinutes: 30 },
        ])
      })
    })

    describe('given the backend returns 400 UNKNOWN_SPECIALTY', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.put(SPECIALTIES_URL, () =>
            HttpResponse.json({ title: 'Unknown.', status: 400, code: UNKNOWN_SPECIALTY_CODE }, { status: 400 }),
          ),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const result = await service
          .replaceSpecialtyEnablements(MEDIC_ID, [{ specialtyId: SPECIALTY_ID, consultationDurationMinutes: 30 }], ACCESS_TOKEN)
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(UNKNOWN_SPECIALTY_CODE)
        }
      })
    })
  })

  describe('getConsultingRoomNumber', () => {
    describe('given the médico has a number assigned', () => {
      it('then it resolves with that number', async () => {
        // Given
        server.use(http.get(CONSULTING_ROOM_NUMBER_URL, () => HttpResponse.json({ medic_id: MEDIC_ID, consulting_room_number: 12 })))
        const service = new HttpMedicConfigurationService()

        // When / Then
        await expect(service.getConsultingRoomNumber(MEDIC_ID, ACCESS_TOKEN)).resolves.toBe(12)
      })
    })

    describe('given the médico has no number assigned', () => {
      it('then it resolves with null', async () => {
        // Given
        server.use(http.get(CONSULTING_ROOM_NUMBER_URL, () => HttpResponse.json({ medic_id: MEDIC_ID, consulting_room_number: null })))
        const service = new HttpMedicConfigurationService()

        // When / Then
        await expect(service.getConsultingRoomNumber(MEDIC_ID, ACCESS_TOKEN)).resolves.toBeNull()
      })
    })
  })

  describe('assignConsultingRoomNumber', () => {
    describe('given a null number (clearing the assignment)', () => {
      it('then it sends an explicit null and resolves with the cleared value', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.put(CONSULTING_ROOM_NUMBER_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json({ medic_id: MEDIC_ID, consulting_room_number: null })
          }),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const result = await service.assignConsultingRoomNumber(MEDIC_ID, null, ACCESS_TOKEN)

        // Then
        expect(capturedBody).toEqual({ consulting_room_number: null })
        expect(result).toBeNull()
      })
    })

    describe('given the backend returns 403 MEDIC_CONFIGURATION_NOT_ALLOWED', () => {
      it('then it rejects with that AppError code', async () => {
        // Given
        server.use(
          http.put(CONSULTING_ROOM_NUMBER_URL, () =>
            HttpResponse.json(
              { title: 'Not allowed.', status: 403, code: MEDIC_CONFIGURATION_NOT_ALLOWED_CODE },
              { status: 403 },
            ),
          ),
        )
        const service = new HttpMedicConfigurationService()

        // When
        const result = await service.assignConsultingRoomNumber(MEDIC_ID, 4, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result) && result.code).toBe(MEDIC_CONFIGURATION_NOT_ALLOWED_CODE)
      })
    })
  })
})
