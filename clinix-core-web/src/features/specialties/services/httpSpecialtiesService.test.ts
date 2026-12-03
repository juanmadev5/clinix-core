import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { HttpSpecialtiesService } from './httpSpecialtiesService'
import { SPECIALTY_CREATION_NOT_ALLOWED_CODE, SPECIALTY_NAME_ALREADY_REGISTERED_CODE } from './specialtyErrorCodes'

const SPECIALTIES_URL = `${API_BASE_URL}/api/v1/specialties`
const SPECIALTY_ID = '22222222-2222-2222-2222-222222222222'
const ACCESS_TOKEN = 'fake-access-token'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpSpecialtiesService', () => {
  describe('createSpecialty', () => {
    describe('given the backend returns 201 with the created specialty', () => {
      it('then it resolves with the specialty mapped from snake_case to camelCase', async () => {
        // Given
        let capturedBody: unknown
        let capturedAuthHeader: string | null = null
        server.use(
          http.post(SPECIALTIES_URL, async ({ request }) => {
            capturedBody = await request.json()
            capturedAuthHeader = request.headers.get('Authorization')
            return HttpResponse.json({ specialty_id: SPECIALTY_ID, name: 'Cardiología' }, { status: 201 })
          }),
        )
        const service = new HttpSpecialtiesService()

        // When
        const specialty = await service.createSpecialty({ name: 'Cardiología' }, ACCESS_TOKEN)

        // Then
        expect(capturedAuthHeader).toBe(`Bearer ${ACCESS_TOKEN}`)
        expect(capturedBody).toEqual({ name: 'Cardiología' })
        expect(specialty).toEqual({ id: SPECIALTY_ID, name: 'Cardiología' })
      })
    })

    describe('given the backend returns 403 SPECIALTY_CREATION_NOT_ALLOWED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(SPECIALTIES_URL, () =>
            HttpResponse.json(
              { title: 'Not allowed.', status: 403, code: SPECIALTY_CREATION_NOT_ALLOWED_CODE },
              { status: 403 },
            ),
          ),
        )
        const service = new HttpSpecialtiesService()

        // When
        const result = await service.createSpecialty({ name: 'Cardiología' }, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(SPECIALTY_CREATION_NOT_ALLOWED_CODE)
        }
      })
    })

    describe('given the backend returns 409 SPECIALTY_NAME_ALREADY_REGISTERED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(SPECIALTIES_URL, () =>
            HttpResponse.json(
              { title: 'Already registered.', status: 409, code: SPECIALTY_NAME_ALREADY_REGISTERED_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpSpecialtiesService()

        // When
        const result = await service.createSpecialty({ name: 'Cardiología' }, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(SPECIALTY_NAME_ALREADY_REGISTERED_CODE)
        }
      })
    })

    describe('given the backend returns 400 VALIDATION_FAILED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(SPECIALTIES_URL, () =>
            HttpResponse.json({ title: 'Invalid.', status: 400, code: VALIDATION_FAILED_CODE }, { status: 400 }),
          ),
        )
        const service = new HttpSpecialtiesService()

        // When
        const result = await service.createSpecialty({ name: '' }, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(VALIDATION_FAILED_CODE)
        }
      })
    })
  })

  describe('listSpecialties', () => {
    describe('given the first page, no filters', () => {
      it('then it sends page/page_size and maps the paginated response', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(SPECIALTIES_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({
              items: [{ specialty_id: SPECIALTY_ID, name: 'Cardiología' }],
              page: 1,
              page_size: 20,
              total_count: 1,
              total_pages: 1,
            })
          }),
        )
        const service = new HttpSpecialtiesService()

        // When
        const result = await service.listSpecialties(1, 20, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.get('page')).toBe('1')
        expect(capturedSearchParams?.get('page_size')).toBe('20')
        expect(result).toEqual({
          items: [{ id: SPECIALTY_ID, name: 'Cardiología' }],
          page: 1,
          pageSize: 20,
          totalCount: 1,
          totalPages: 1,
        })
      })
    })

    describe('given the backend returns pagination fields as numeric strings', () => {
      it('then it normalizes them to numbers', async () => {
        // Given
        server.use(
          http.get(SPECIALTIES_URL, () =>
            HttpResponse.json({ items: [], page: '2', page_size: '20', total_count: '21', total_pages: '2' }),
          ),
        )
        const service = new HttpSpecialtiesService()

        // When
        const result = await service.listSpecialties(2, 20, ACCESS_TOKEN)

        // Then
        expect(result).toEqual({ items: [], page: 2, pageSize: 20, totalCount: 21, totalPages: 2 })
      })
    })
  })
})
