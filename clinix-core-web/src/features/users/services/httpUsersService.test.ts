import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { RATE_LIMIT_EXCEEDED_CODE, VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { INVALID_CREDENTIALS_CODE } from '../../auth/services/authErrorCodes'
import { HttpUsersService } from './httpUsersService'
import {
  EMAIL_ALREADY_REGISTERED_CODE,
  USER_ALREADY_ACTIVE_CODE,
  USER_ALREADY_DEACTIVATED_CODE,
  USER_CREATION_NOT_ALLOWED_CODE,
  USER_NOT_FOUND_CODE,
  USER_PASSWORD_RESET_NOT_ALLOWED_CODE,
  USER_STATUS_CHANGE_NOT_ALLOWED_CODE,
} from './userErrorCodes'

const USERS_URL = `${API_BASE_URL}/api/v1/users`
const TARGET_USER_ID = '11111111-1111-1111-1111-111111111111'
const ACCESS_TOKEN = 'fake-access-token'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpUsersService', () => {
  describe('createUser', () => {
    describe('given the backend returns 201 with the created account', () => {
      it('then it resolves with the account mapped from snake_case to camelCase', async () => {
        // Given
        let capturedBody: unknown
        let capturedAuthHeader: string | null = null
        server.use(
          http.post(USERS_URL, async ({ request }) => {
            capturedBody = await request.json()
            capturedAuthHeader = request.headers.get('Authorization')
            return HttpResponse.json(
              {
                user_id: TARGET_USER_ID,
                first_name: 'Ada',
                last_name: 'Lovelace',
                email: 'ada@clinixcore.local',
                role: 'admin',
              },
              { status: 201 },
            )
          }),
        )
        const service = new HttpUsersService()

        // When
        const account = await service.createUser(
          { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@clinixcore.local', password: 'Sup3rSecret!', role: 'Admin' },
          ACCESS_TOKEN,
        )

        // Then
        expect(capturedAuthHeader).toBe(`Bearer ${ACCESS_TOKEN}`)
        expect(capturedBody).toEqual({
          first_name: 'Ada',
          last_name: 'Lovelace',
          email: 'ada@clinixcore.local',
          password: 'Sup3rSecret!',
          role: 'admin',
        })
        expect(account).toEqual({
          id: TARGET_USER_ID,
          firstName: 'Ada',
          lastName: 'Lovelace',
          email: 'ada@clinixcore.local',
          role: 'Admin',
        })
      })
    })

    describe('given the backend returns 403 USER_CREATION_NOT_ALLOWED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(USERS_URL, () =>
            HttpResponse.json(
              { title: 'Not allowed.', status: 403, code: USER_CREATION_NOT_ALLOWED_CODE },
              { status: 403 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service
          .createUser(
            { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@clinixcore.local', password: 'Sup3rSecret!', role: 'Admin' },
            ACCESS_TOKEN,
          )
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(USER_CREATION_NOT_ALLOWED_CODE)
          expect(result.status).toBe(403)
        }
      })
    })

    describe('given the backend returns 409 EMAIL_ALREADY_REGISTERED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(USERS_URL, () =>
            HttpResponse.json(
              { title: 'Already registered.', status: 409, code: EMAIL_ALREADY_REGISTERED_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service
          .createUser(
            { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@clinixcore.local', password: 'Sup3rSecret!', role: 'Admin' },
            ACCESS_TOKEN,
          )
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(EMAIL_ALREADY_REGISTERED_CODE)
        }
      })
    })

    describe('given the backend returns 400 VALIDATION_FAILED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(USERS_URL, () =>
            HttpResponse.json(
              { title: 'Invalid.', status: 400, code: VALIDATION_FAILED_CODE },
              { status: 400 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service
          .createUser(
            { firstName: '', lastName: 'Lovelace', email: 'ada@clinixcore.local', password: 'short', role: 'Admin' },
            ACCESS_TOKEN,
          )
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(VALIDATION_FAILED_CODE)
        }
      })
    })

    describe('given the backend returns 429 RATE_LIMIT_EXCEEDED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(USERS_URL, () =>
            HttpResponse.json(
              { title: 'Too many requests.', status: 429, code: RATE_LIMIT_EXCEEDED_CODE },
              { status: 429 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service
          .createUser(
            { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@clinixcore.local', password: 'Sup3rSecret!', role: 'Admin' },
            ACCESS_TOKEN,
          )
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(RATE_LIMIT_EXCEEDED_CODE)
        }
      })
    })
  })

  describe('deactivateUser', () => {
    describe('given no step-up password is needed', () => {
      it('then it sends current_password as null and resolves with the updated status', async () => {
        // Given
        let capturedBody: unknown
        const deactivateUrl = `${USERS_URL}/${TARGET_USER_ID}/deactivate`
        server.use(
          http.put(deactivateUrl, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json({
              user_id: TARGET_USER_ID,
              first_name: 'Ada',
              last_name: 'Lovelace',
              email: 'ada@clinixcore.local',
              role: 'medic',
              is_active: false,
            })
          }),
        )
        const service = new HttpUsersService()

        // When
        const status = await service.deactivateUser(TARGET_USER_ID, ACCESS_TOKEN)

        // Then
        expect(capturedBody).toEqual({ current_password: null })
        expect(status).toEqual({
          id: TARGET_USER_ID,
          firstName: 'Ada',
          lastName: 'Lovelace',
          email: 'ada@clinixcore.local',
          role: 'Medic',
          isActive: false,
        })
      })
    })

    describe('given a step-up password is supplied', () => {
      it('then it sends it as current_password', async () => {
        // Given
        let capturedBody: unknown
        const deactivateUrl = `${USERS_URL}/${TARGET_USER_ID}/deactivate`
        server.use(
          http.put(deactivateUrl, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json({
              user_id: TARGET_USER_ID,
              first_name: 'Ada',
              last_name: 'Lovelace',
              email: 'ada@clinixcore.local',
              role: 'admin',
              is_active: false,
            })
          }),
        )
        const service = new HttpUsersService()

        // When
        await service.deactivateUser(TARGET_USER_ID, ACCESS_TOKEN, 'my-current-password')

        // Then
        expect(capturedBody).toEqual({ current_password: 'my-current-password' })
      })
    })

    describe('given the backend returns 401 INVALID_CREDENTIALS for a missing/wrong step-up password', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        const deactivateUrl = `${USERS_URL}/${TARGET_USER_ID}/deactivate`
        server.use(
          http.put(deactivateUrl, () =>
            HttpResponse.json(
              { title: 'Invalid credentials.', status: 401, code: INVALID_CREDENTIALS_CODE },
              { status: 401 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.deactivateUser(TARGET_USER_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(INVALID_CREDENTIALS_CODE)
        }
      })
    })

    describe('given the backend returns 403 USER_STATUS_CHANGE_NOT_ALLOWED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        const deactivateUrl = `${USERS_URL}/${TARGET_USER_ID}/deactivate`
        server.use(
          http.put(deactivateUrl, () =>
            HttpResponse.json(
              { title: 'Not allowed.', status: 403, code: USER_STATUS_CHANGE_NOT_ALLOWED_CODE },
              { status: 403 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.deactivateUser(TARGET_USER_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(USER_STATUS_CHANGE_NOT_ALLOWED_CODE)
        }
      })
    })

    describe('given the backend returns 404 USER_NOT_FOUND', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        const deactivateUrl = `${USERS_URL}/${TARGET_USER_ID}/deactivate`
        server.use(
          http.put(deactivateUrl, () =>
            HttpResponse.json({ title: 'Not found.', status: 404, code: USER_NOT_FOUND_CODE }, { status: 404 }),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.deactivateUser(TARGET_USER_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(USER_NOT_FOUND_CODE)
        }
      })
    })

    describe('given the backend returns 409 USER_ALREADY_DEACTIVATED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        const deactivateUrl = `${USERS_URL}/${TARGET_USER_ID}/deactivate`
        server.use(
          http.put(deactivateUrl, () =>
            HttpResponse.json(
              { title: 'Already deactivated.', status: 409, code: USER_ALREADY_DEACTIVATED_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.deactivateUser(TARGET_USER_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(USER_ALREADY_DEACTIVATED_CODE)
        }
      })
    })
  })

  describe('reactivateUser', () => {
    describe('given the backend returns 409 USER_ALREADY_ACTIVE', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        const reactivateUrl = `${USERS_URL}/${TARGET_USER_ID}/reactivate`
        server.use(
          http.put(reactivateUrl, () =>
            HttpResponse.json(
              { title: 'Already active.', status: 409, code: USER_ALREADY_ACTIVE_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.reactivateUser(TARGET_USER_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(USER_ALREADY_ACTIVE_CODE)
        }
      })
    })

    describe('given the backend returns 200 with the reactivated account', () => {
      it('then it resolves with isActive true', async () => {
        // Given
        const reactivateUrl = `${USERS_URL}/${TARGET_USER_ID}/reactivate`
        server.use(
          http.put(reactivateUrl, () =>
            HttpResponse.json({
              user_id: TARGET_USER_ID,
              first_name: 'Ada',
              last_name: 'Lovelace',
              email: 'ada@clinixcore.local',
              role: 'reception',
              is_active: true,
            }),
          ),
        )
        const service = new HttpUsersService()

        // When
        const status = await service.reactivateUser(TARGET_USER_ID, ACCESS_TOKEN)

        // Then
        expect(status.isActive).toBe(true)
        expect(status.role).toBe('Reception')
      })
    })
  })

  describe('listUsers', () => {
    describe('given no filters, requesting the first page', () => {
      it('then it sends only page/page_size and maps the paginated response', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(USERS_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({
              items: [
                {
                  user_id: TARGET_USER_ID,
                  first_name: 'Ada',
                  last_name: 'Lovelace',
                  email: 'ada@clinixcore.local',
                  role: 'medic',
                  is_active: true,
                  created_by: null,
                },
              ],
              page: 1,
              page_size: 20,
              total_count: 1,
              total_pages: 1,
            })
          }),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.listUsers({}, 1, 20, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.get('role')).toBeNull()
        expect(capturedSearchParams?.get('is_active')).toBeNull()
        expect(capturedSearchParams?.get('page')).toBe('1')
        expect(capturedSearchParams?.get('page_size')).toBe('20')
        expect(result).toEqual({
          items: [
            {
              id: TARGET_USER_ID,
              firstName: 'Ada',
              lastName: 'Lovelace',
              email: 'ada@clinixcore.local',
              role: 'Medic',
              isActive: true,
            },
          ],
          page: 1,
          pageSize: 20,
          totalCount: 1,
          totalPages: 1,
        })
      })
    })

    describe('given a role and an is_active filter', () => {
      it('then it sends them translated to the wire role/boolean query params', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(USERS_URL, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({ items: [], page: 2, page_size: 10, total_count: 0, total_pages: 0 })
          }),
        )
        const service = new HttpUsersService()

        // When
        await service.listUsers({ role: 'Reception', isActive: false }, 2, 10, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.get('role')).toBe('reception')
        expect(capturedSearchParams?.get('is_active')).toBe('false')
        expect(capturedSearchParams?.get('page')).toBe('2')
        expect(capturedSearchParams?.get('page_size')).toBe('10')
      })
    })

    describe('given the backend returns pagination fields as numeric strings', () => {
      it('then it normalizes them to numbers', async () => {
        // Given
        server.use(
          http.get(USERS_URL, () =>
            HttpResponse.json({ items: [], page: '3', page_size: '20', total_count: '45', total_pages: '3' }),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.listUsers({}, 3, 20, ACCESS_TOKEN)

        // Then
        expect(result).toEqual({ items: [], page: 3, pageSize: 20, totalCount: 45, totalPages: 3 })
      })
    })

    describe('given the backend returns 403 because the acting role may never list accounts', () => {
      it('then it rejects with an AppError carrying that status', async () => {
        // Given
        server.use(
          http.get(USERS_URL, () => HttpResponse.json({ title: 'Forbidden.', status: 403 }, { status: 403 })),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.listUsers({}, 1, 20, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.status).toBe(403)
        }
      })
    })
  })

  describe('resetPassword', () => {
    describe('given the backend returns 200 with the reset confirmation', () => {
      it('then it resolves with the account and the reset timestamp, never the password itself', async () => {
        // Given
        const resetUrl = `${USERS_URL}/${TARGET_USER_ID}/reset-password`
        server.use(
          http.put(resetUrl, () =>
            HttpResponse.json({
              user_id: TARGET_USER_ID,
              first_name: 'Ada',
              last_name: 'Lovelace',
              email: 'ada@clinixcore.local',
              role: 'display',
              password_reset_at: '2026-11-30T12:00:00Z',
            }),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.resetPassword(TARGET_USER_ID, ACCESS_TOKEN)

        // Then
        expect(result).toEqual({
          id: TARGET_USER_ID,
          firstName: 'Ada',
          lastName: 'Lovelace',
          email: 'ada@clinixcore.local',
          role: 'Display',
          passwordResetAt: '2026-11-30T12:00:00Z',
        })
      })
    })

    describe('given the backend returns 403 USER_PASSWORD_RESET_NOT_ALLOWED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        const resetUrl = `${USERS_URL}/${TARGET_USER_ID}/reset-password`
        server.use(
          http.put(resetUrl, () =>
            HttpResponse.json(
              { title: 'Not allowed.', status: 403, code: USER_PASSWORD_RESET_NOT_ALLOWED_CODE },
              { status: 403 },
            ),
          ),
        )
        const service = new HttpUsersService()

        // When
        const result = await service.resetPassword(TARGET_USER_ID, ACCESS_TOKEN).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(USER_PASSWORD_RESET_NOT_ALLOWED_CODE)
        }
      })
    })
  })
})
