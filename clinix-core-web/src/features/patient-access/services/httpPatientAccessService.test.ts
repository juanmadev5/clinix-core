import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { RATE_LIMIT_EXCEEDED_CODE } from '../../../shared/errors/errorCodes'
import { HttpPatientAccessService } from './httpPatientAccessService'
import { PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE_CODE, PATIENT_NOT_FOUND_CODE } from './patientAccessErrorCodes'

const PATIENT_ID = '11111111-1111-1111-1111-111111111111'
const GRANTEE_ID = '22222222-2222-2222-2222-222222222222'
const ADMIN_ID = '33333333-3333-3333-3333-333333333333'
const ACCESS_TOKEN = 'fake-access-token'
const LOOKUP_URL = `${API_BASE_URL}/api/v1/patients/lookup`
const GRANTS_URL = `${API_BASE_URL}/api/v1/patients/${PATIENT_ID}/access-grants`

const GRANT_RESPONSE_DTO = {
  patient_id: PATIENT_ID,
  grantee_user_id: GRANTEE_ID,
  grantee_first_name: 'Grace',
  grantee_last_name: 'Hopper',
  grantee_role: 'special',
  granted_by: ADMIN_ID,
  granted_at: '2026-12-01T10:00:00Z',
}

const EXPECTED_GRANT = {
  patientId: PATIENT_ID,
  granteeUserId: GRANTEE_ID,
  granteeFirstName: 'Grace',
  granteeLastName: 'Hopper',
  granteeRole: 'Special',
  grantedBy: ADMIN_ID,
  grantedAt: '2026-12-01T10:00:00Z',
}

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpPatientAccessService', () => {
  describe('lookupPatient', () => {
    describe('given a document id with surrounding whitespace that matches a patient', () => {
      it('then it posts the trimmed id in the body (never the URL) and maps the result', async () => {
        // Given
        let capturedBody: unknown
        let capturedUrl = ''
        server.use(
          http.post(LOOKUP_URL, async ({ request }) => {
            capturedBody = await request.json()
            capturedUrl = request.url
            return HttpResponse.json({ patient_id: PATIENT_ID, full_name: 'Ada Lovelace' })
          }),
        )
        const service = new HttpPatientAccessService()

        // When
        const result = await service.lookupPatient('  DNI-123 ', ACCESS_TOKEN)

        // Then
        expect(capturedBody).toEqual({ document_id: 'DNI-123' })
        expect(capturedUrl).not.toContain('DNI-123')
        expect(result).toEqual({ patientId: PATIENT_ID, fullName: 'Ada Lovelace' })
      })
    })

    describe.each([
      [404, PATIENT_NOT_FOUND_CODE],
      [429, RATE_LIMIT_EXCEEDED_CODE],
    ])('given the backend answers %i %s', (status, code) => {
      it('then it rejects with that AppError code', async () => {
        // Given
        server.use(http.post(LOOKUP_URL, () => HttpResponse.json({ title: 'Nope.', status, code }, { status })))
        const service = new HttpPatientAccessService()

        // When
        const result = await service.lookupPatient('DNI-999', ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result) && result.code).toBe(code)
      })
    })
  })

  describe('listGrants', () => {
    it('then it sends page/page_size and maps each grant, wire role included', async () => {
      // Given
      let capturedSearchParams: URLSearchParams | undefined
      server.use(
        http.get(GRANTS_URL, ({ request }) => {
          capturedSearchParams = new URL(request.url).searchParams
          return HttpResponse.json({ items: [GRANT_RESPONSE_DTO], page: 1, page_size: 20, total_count: 1, total_pages: 1 })
        }),
      )
      const service = new HttpPatientAccessService()

      // When
      const result = await service.listGrants(PATIENT_ID, 1, 20, ACCESS_TOKEN)

      // Then
      expect(capturedSearchParams?.get('page')).toBe('1')
      expect(capturedSearchParams?.get('page_size')).toBe('20')
      expect(result).toEqual({ items: [EXPECTED_GRANT], page: 1, pageSize: 20, totalCount: 1, totalPages: 1 })
    })
  })

  describe('grantAccess', () => {
    describe('given the backend returns 201 with the grant', () => {
      it('then it posts the grantee id and resolves with the mapped grant', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.post(GRANTS_URL, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json(GRANT_RESPONSE_DTO, { status: 201 })
          }),
        )
        const service = new HttpPatientAccessService()

        // When
        const grant = await service.grantAccess(PATIENT_ID, GRANTEE_ID, ACCESS_TOKEN)

        // Then
        expect(capturedBody).toEqual({ grantee_user_id: GRANTEE_ID })
        expect(grant).toEqual(EXPECTED_GRANT)
      })
    })

    describe('given the backend returns 400 PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE', () => {
      it('then it rejects with that AppError code', async () => {
        // Given
        server.use(
          http.post(GRANTS_URL, () =>
            HttpResponse.json(
              { title: 'Not eligible.', status: 400, code: PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE_CODE },
              { status: 400 },
            ),
          ),
        )
        const service = new HttpPatientAccessService()

        // When
        const result = await service.grantAccess(PATIENT_ID, GRANTEE_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result) && result.code).toBe(PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE_CODE)
      })
    })
  })

  describe('revokeAccess', () => {
    it('then it deletes the grant by grantee id and resolves on 204', async () => {
      // Given
      let wasCalled = false
      server.use(
        http.delete(`${GRANTS_URL}/${GRANTEE_ID}`, () => {
          wasCalled = true
          return new HttpResponse(null, { status: 204 })
        }),
      )
      const service = new HttpPatientAccessService()

      // When
      await service.revokeAccess(PATIENT_ID, GRANTEE_ID, ACCESS_TOKEN)

      // Then
      expect(wasCalled).toBe(true)
    })
  })
})
