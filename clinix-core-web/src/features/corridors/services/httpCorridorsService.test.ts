import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import {
  CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED_CODE,
  MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE,
} from './corridorErrorCodes'
import { HttpCorridorsService } from './httpCorridorsService'

const CORRIDOR_ID = '11111111-1111-1111-1111-111111111111'
const OTHER_CORRIDOR_ID = '22222222-2222-2222-2222-222222222222'
const MEDIC_ID = '33333333-3333-3333-3333-333333333333'
const ROOM_ID = '44444444-4444-4444-4444-444444444444'
const ASSIGNMENT_ID = '55555555-5555-5555-5555-555555555555'
const ACCESS_TOKEN = 'fake-access-token'
const CORRIDORS_URL = `${API_BASE_URL}/api/v1/corridors`
const CONSULTING_ROOMS_URL = `${CORRIDORS_URL}/${CORRIDOR_ID}/consulting-rooms`
const MEDIC_ASSIGNMENTS_URL = `${CORRIDORS_URL}/${CORRIDOR_ID}/medic-assignments`
const ELIGIBLE_MEDICS_URL = `${API_BASE_URL}/api/v1/medics/corridor-eligible`

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

async function captureRejection(promise: Promise<unknown>): Promise<unknown> {
  return promise.catch((error: unknown) => error)
}

describe('HttpCorridorsService', () => {
  describe('listCorridors', () => {
    describe('given a page of corridors', () => {
      it('then it sends page/page_size with the bearer token and maps the page', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        let capturedAuthHeader: string | null = null
        server.use(
          http.get(CORRIDORS_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            capturedAuthHeader = request.headers.get('Authorization')
            return HttpResponse.json({
              items: [{ corridor_id: CORRIDOR_ID, name: 'Pasillo A' }],
              page: 1,
              page_size: 100,
              total_count: 1,
              total_pages: 1,
            })
          }),
        )
        const service = new HttpCorridorsService()

        // When
        const result = await service.listCorridors(1, 100, ACCESS_TOKEN)

        // Then
        expect(capturedAuthHeader).toBe(`Bearer ${ACCESS_TOKEN}`)
        expect(capturedSearchParams?.get('page')).toBe('1')
        expect(capturedSearchParams?.get('page_size')).toBe('100')
        expect(result).toEqual({
          items: [{ id: CORRIDOR_ID, name: 'Pasillo A' }],
          page: 1,
          pageSize: 100,
          totalCount: 1,
          totalPages: 1,
        })
      })
    })
  })

  describe('createCorridor', () => {
    describe('given the backend returns 201', () => {
      it('then it posts the trimmed name and maps the created corridor', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.post(CORRIDORS_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json({ corridor_id: CORRIDOR_ID, name: 'Pasillo A' }, { status: 201 })
          }),
        )
        const service = new HttpCorridorsService()

        // When
        const corridor = await service.createCorridor({ name: '  Pasillo A ' }, ACCESS_TOKEN)

        // Then
        expect(capturedBody).toEqual({ name: 'Pasillo A' })
        expect(corridor).toEqual({ id: CORRIDOR_ID, name: 'Pasillo A' })
      })
    })
  })

  describe('createConsultingRoom', () => {
    describe('given the backend returns 201', () => {
      it('then it posts the number to the corridor and maps the room', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.post(CONSULTING_ROOMS_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json(
              { consulting_room_id: ROOM_ID, corridor_id: CORRIDOR_ID, number: 12 },
              { status: 201 },
            )
          }),
        )
        const service = new HttpCorridorsService()

        // When
        const room = await service.createConsultingRoom(CORRIDOR_ID, 12, ACCESS_TOKEN)

        // Then
        expect(capturedBody).toEqual({ number: 12 })
        expect(room).toEqual({ id: ROOM_ID, corridorId: CORRIDOR_ID, number: 12 })
      })
    })

    describe('given the backend returns 409 CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED', () => {
      it('then it rejects with that exact AppError code', async () => {
        // Given
        server.use(
          http.post(CONSULTING_ROOMS_URL, () =>
            HttpResponse.json(
              { title: 'Conflict.', status: 409, code: CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpCorridorsService()

        // When
        const result = await captureRejection(service.createConsultingRoom(CORRIDOR_ID, 12, ACCESS_TOKEN))

        // Then
        expect(isAppError(result) && result.code).toBe(CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED_CODE)
      })
    })
  })

  describe('listConsultingRooms', () => {
    describe('given numbers serialized as numeric strings', () => {
      it('then it normalizes them to numbers', async () => {
        // Given
        server.use(
          http.get(CONSULTING_ROOMS_URL, () =>
            HttpResponse.json({
              items: [{ consulting_room_id: ROOM_ID, corridor_id: CORRIDOR_ID, number: '7' }],
              page: 1,
              page_size: 20,
              total_count: 1,
              total_pages: 1,
            }),
          ),
        )
        const service = new HttpCorridorsService()

        // When
        const result = await service.listConsultingRooms(CORRIDOR_ID, 1, 20, ACCESS_TOKEN)

        // Then
        expect(result.items).toEqual([{ id: ROOM_ID, corridorId: CORRIDOR_ID, number: 7 }])
      })
    })
  })

  describe('assignMedic', () => {
    describe('given the backend returns 201', () => {
      it('then it posts the médico id and maps the assignment', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.post(MEDIC_ASSIGNMENTS_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json(
              {
                assignment_id: ASSIGNMENT_ID,
                corridor_id: CORRIDOR_ID,
                medic_id: MEDIC_ID,
                medic_first_name: 'Grace',
                medic_last_name: 'Hopper',
                assigned_at: '2026-12-03T10:00:00Z',
              },
              { status: 201 },
            )
          }),
        )
        const service = new HttpCorridorsService()

        // When
        const assignment = await service.assignMedic(CORRIDOR_ID, MEDIC_ID, ACCESS_TOKEN)

        // Then
        expect(capturedBody).toEqual({ medic_id: MEDIC_ID })
        expect(assignment).toEqual({
          id: ASSIGNMENT_ID,
          corridorId: CORRIDOR_ID,
          medicId: MEDIC_ID,
          medicFirstName: 'Grace',
          medicLastName: 'Hopper',
          assignedAt: '2026-12-03T10:00:00Z',
        })
      })
    })

    describe('given the backend returns 400 MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT', () => {
      it('then it rejects with that exact AppError code', async () => {
        // Given
        server.use(
          http.post(MEDIC_ASSIGNMENTS_URL, () =>
            HttpResponse.json(
              { title: 'Not eligible.', status: 400, code: MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE },
              { status: 400 },
            ),
          ),
        )
        const service = new HttpCorridorsService()

        // When
        const result = await captureRejection(service.assignMedic(CORRIDOR_ID, MEDIC_ID, ACCESS_TOKEN))

        // Then
        expect(isAppError(result) && result.code).toBe(MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE)
      })
    })
  })

  describe('listCorridorEligibleMedics', () => {
    describe('given médicos with and without a current corridor', () => {
      it('then it maps each one, keeping a null corridor as null', async () => {
        // Given
        server.use(
          http.get(ELIGIBLE_MEDICS_URL, () =>
            HttpResponse.json({
              items: [
                { medic_id: MEDIC_ID, first_name: 'Grace', last_name: 'Hopper', consulting_room_number: 3, corridor_id: null },
                {
                  medic_id: 'medic-2',
                  first_name: 'Alan',
                  last_name: 'Turing',
                  consulting_room_number: 4,
                  corridor_id: OTHER_CORRIDOR_ID,
                },
              ],
              page: 1,
              page_size: 100,
              total_count: 2,
              total_pages: 1,
            }),
          ),
        )
        const service = new HttpCorridorsService()

        // When
        const result = await service.listCorridorEligibleMedics(1, 100, ACCESS_TOKEN)

        // Then
        expect(result.items).toEqual([
          { medicId: MEDIC_ID, firstName: 'Grace', lastName: 'Hopper', consultingRoomNumber: 3, corridorId: null },
          { medicId: 'medic-2', firstName: 'Alan', lastName: 'Turing', consultingRoomNumber: 4, corridorId: OTHER_CORRIDOR_ID },
        ])
      })
    })
  })
})
