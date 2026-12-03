import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { HttpPatientsService } from './httpPatientsService'
import { PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE, PATIENT_NOT_FOUND_CODE } from './patientErrorCodes'

const PATIENTS_URL = `${API_BASE_URL}/api/v1/patients`
const PATIENT_ID = '33333333-3333-3333-3333-333333333333'
const ACCESS_TOKEN = 'fake-access-token'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpPatientsService', () => {
  describe('createPatient', () => {
    describe('given the backend returns 201 with the registered patient', () => {
      it('then it resolves with the patient mapped from snake_case to camelCase', async () => {
        // Given
        let capturedBody: unknown
        let capturedAuthHeader: string | null = null
        server.use(
          http.post(PATIENTS_URL, async ({ request }) => {
            capturedBody = await request.json()
            capturedAuthHeader = request.headers.get('Authorization')
            return HttpResponse.json(
              {
                patient_id: PATIENT_ID,
                full_name: 'Ada Lovelace',
                document_id: 'DNI-123',
                date_of_birth: '1990-01-15',
                phone: '+54 11 1234-5678',
              },
              { status: 201 },
            )
          }),
        )
        const service = new HttpPatientsService()

        // When
        const patient = await service.createPatient(
          { fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: '+54 11 1234-5678' },
          ACCESS_TOKEN,
        )

        // Then
        expect(capturedAuthHeader).toBe(`Bearer ${ACCESS_TOKEN}`)
        expect(capturedBody).toEqual({
          full_name: 'Ada Lovelace',
          document_id: 'DNI-123',
          date_of_birth: '1990-01-15',
          phone: '+54 11 1234-5678',
        })
        expect(patient).toEqual({
          id: PATIENT_ID,
          fullName: 'Ada Lovelace',
          documentId: 'DNI-123',
          dateOfBirth: '1990-01-15',
          phone: '+54 11 1234-5678',
        })
      })
    })

    describe('given an empty phone', () => {
      it('then it sends null for phone instead of an empty string', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.post(PATIENTS_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json(
              {
                patient_id: PATIENT_ID,
                full_name: 'Ada Lovelace',
                document_id: 'DNI-123',
                date_of_birth: '1990-01-15',
                phone: null,
              },
              { status: 201 },
            )
          }),
        )
        const service = new HttpPatientsService()

        // When
        await service.createPatient(
          { fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: '' },
          ACCESS_TOKEN,
        )

        // Then
        expect(capturedBody).toMatchObject({ phone: null })
      })
    })

    describe('given the backend returns 409 PATIENT_DOCUMENT_ID_ALREADY_REGISTERED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(PATIENTS_URL, () =>
            HttpResponse.json(
              { title: 'Already registered.', status: 409, code: PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpPatientsService()

        // When
        const result = await service
          .createPatient({ fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: '' }, ACCESS_TOKEN)
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE)
        }
      })
    })

    describe('given the backend returns 400 VALIDATION_FAILED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(PATIENTS_URL, () =>
            HttpResponse.json({ title: 'Invalid.', status: 400, code: VALIDATION_FAILED_CODE }, { status: 400 }),
          ),
        )
        const service = new HttpPatientsService()

        // When
        const result = await service
          .createPatient({ fullName: '', documentId: '', dateOfBirth: '', phone: '' }, ACCESS_TOKEN)
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(VALIDATION_FAILED_CODE)
        }
      })
    })
  })

  describe('listPatients', () => {
    describe('given the first page', () => {
      it('then it sends page/page_size and maps the paginated response', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(PATIENTS_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({
              items: [
                {
                  patient_id: PATIENT_ID,
                  full_name: 'Ada Lovelace',
                  document_id: 'DNI-123',
                  date_of_birth: '1990-01-15',
                  phone: null,
                },
              ],
              page: 1,
              page_size: 20,
              total_count: 1,
              total_pages: 1,
            })
          }),
        )
        const service = new HttpPatientsService()

        // When
        const result = await service.listPatients({}, 1, 20, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.get('page')).toBe('1')
        expect(capturedSearchParams?.get('page_size')).toBe('20')
        expect(capturedSearchParams?.has('search')).toBe(false)
        expect(result).toEqual({
          items: [
            { id: PATIENT_ID, fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null },
          ],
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
          http.get(PATIENTS_URL, () =>
            HttpResponse.json({ items: [], page: '2', page_size: '20', total_count: '21', total_pages: '2' }),
          ),
        )
        const service = new HttpPatientsService()

        // When
        const result = await service.listPatients({}, 2, 20, ACCESS_TOKEN)

        // Then
        expect(result).toEqual({ items: [], page: 2, pageSize: 20, totalCount: 21, totalPages: 2 })
      })
    })
  })

  describe('listPatients with a search', () => {
    describe('given a search with surrounding whitespace', () => {
      it('then it sends the trimmed search as the search query parameter', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(PATIENTS_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({ items: [], page: 1, page_size: 20, total_count: 0, total_pages: 0 })
          }),
        )
        const service = new HttpPatientsService()

        // When
        await service.listPatients({ search: '  lovelace ' }, 1, 20, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.get('search')).toBe('lovelace')
      })
    })
  })

  describe('getPatient', () => {
    describe('given the backend returns the patient', () => {
      it('then it resolves with the patient mapped to camelCase', async () => {
        // Given
        server.use(
          http.get(`${PATIENTS_URL}/${PATIENT_ID}`, () =>
            HttpResponse.json({
              patient_id: PATIENT_ID,
              full_name: 'Ada Lovelace',
              document_id: 'DNI-123',
              date_of_birth: '1990-01-15',
              phone: null,
            }),
          ),
        )
        const service = new HttpPatientsService()

        // When
        const patient = await service.getPatient(PATIENT_ID, ACCESS_TOKEN)

        // Then
        expect(patient).toEqual({
          id: PATIENT_ID,
          fullName: 'Ada Lovelace',
          documentId: 'DNI-123',
          dateOfBirth: '1990-01-15',
          phone: null,
        })
      })
    })

    describe('given the backend returns 404 PATIENT_NOT_FOUND', () => {
      it('then it rejects with that AppError code', async () => {
        // Given
        server.use(
          http.get(`${PATIENTS_URL}/${PATIENT_ID}`, () =>
            HttpResponse.json({ title: 'Not found.', status: 404, code: PATIENT_NOT_FOUND_CODE }, { status: 404 }),
          ),
        )
        const service = new HttpPatientsService()

        // When
        const result = await service.getPatient(PATIENT_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result) && result.code).toBe(PATIENT_NOT_FOUND_CODE)
      })
    })
  })
})
