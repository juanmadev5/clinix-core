import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { INVALID_CREDENTIALS_CODE } from './authErrorCodes'
import { HttpAuthService } from './httpAuthService'

const LOGIN_URL = `${API_BASE_URL}/api/v1/auth/login`

const FAKE_USER_ID = '11111111-1111-1111-1111-111111111111'

// Payload-shaped the same way createMockAccessToken (removed with the mock service) used to -
// an unsigned JWT carrying only the claims mapLoginResponseToSession reads.
function buildAccessToken(email: string, role: string, userId: string = FAKE_USER_ID): string {
  const base64UrlEncode = (value: string) => btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const header = base64UrlEncode(JSON.stringify({ alg: 'none', typ: 'JWT' }))
  const payload = base64UrlEncode(JSON.stringify({ email, role, nameid: userId }))
  return `${header}.${payload}.fake-signature`
}

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpAuthService', () => {
  describe('given the backend returns 200 with an access token', () => {
    describe('when login is called', () => {
      it('then it resolves with the session decoded from that token', async () => {
        // Given
        server.use(
          http.post(LOGIN_URL, () =>
            HttpResponse.json({ access_token: buildAccessToken('medic@clinixcore.local', 'Medic') }),
          ),
        )
        const service = new HttpAuthService()

        // When
        const session = await service.login({
          email: 'medic@clinixcore.local',
          password: 'Medic123!',
        })

        // Then
        expect(session.user).toEqual({ id: FAKE_USER_ID, email: 'medic@clinixcore.local', role: 'Medic' })
        expect(session.accessToken).toBeTruthy()
      })
    })
  })

  describe('given the backend returns 401 INVALID_CREDENTIALS', () => {
    describe('when login is called', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(LOGIN_URL, () =>
            HttpResponse.json(
              { title: 'Invalid email or password.', status: 401, code: INVALID_CREDENTIALS_CODE },
              { status: 401 },
            ),
          ),
        )
        const service = new HttpAuthService()

        // When / Then
        await expect(
          service.login({ email: 'unknown@clinixcore.local', password: 'whatever123' }),
        ).rejects.toEqual({
          code: INVALID_CREDENTIALS_CODE,
          message: 'Invalid email or password.',
          status: 401,
          fieldErrors: undefined,
        })
      })
    })
  })

  describe('given the backend returns 400 VALIDATION_FAILED with field errors', () => {
    describe('when login is called', () => {
      it('then it rejects with an AppError naming the invalid field', async () => {
        // Given
        server.use(
          http.post(LOGIN_URL, () =>
            HttpResponse.json(
              {
                title: 'One or more fields are invalid.',
                status: 400,
                code: VALIDATION_FAILED_CODE,
                errors: [{ field: 'password', message: "'Password' must not be empty." }],
              },
              { status: 400 },
            ),
          ),
        )
        const service = new HttpAuthService()

        // When
        const result = await service.login({ email: 'medic@clinixcore.local', password: '' }).catch(
          (error: unknown) => error,
        )

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(VALIDATION_FAILED_CODE)
          expect(result.fieldErrors).toEqual([
            { field: 'password', message: "'Password' must not be empty." },
          ])
        }
      })
    })
  })

  describe('given the backend is unreachable', () => {
    describe('when login is called', () => {
      it('then it rejects with the unknown-error AppError, never a raw network exception', async () => {
        // Given
        server.use(http.post(LOGIN_URL, () => HttpResponse.error()))
        const service = new HttpAuthService()

        // When
        const result = await service
          .login({ email: 'medic@clinixcore.local', password: 'Medic123!' })
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.status).toBe(0)
        }
      })
    })
  })
})
