import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { isAppError } from '../errors/AppError'
import { logger } from '../lib/logger'
import { API_BASE_URL } from './apiConfig'
import { apiRequest, setUnauthorizedHandler } from './httpClient'

const TEST_PATH = '/api/v1/test-resource'
const TEST_URL = `${API_BASE_URL}${TEST_PATH}`
const UNAUTHORIZED_BODY = { title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  setUnauthorizedHandler(null)
})
afterAll(() => server.close())

describe('apiRequest - 401 retry', () => {
  describe('given a registered unauthorized handler that resolves to a new access token', () => {
    describe('when the first attempt gets a 401 and the retried request succeeds with that token', () => {
      it('then it resolves with the retried response body, not the original 401', async () => {
        // Given
        let callCount = 0
        server.use(
          http.get(TEST_URL, ({ request }) => {
            callCount += 1
            if (callCount === 1) {
              return HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })
            }
            if (request.headers.get('Authorization') === 'Bearer new-token') {
              return HttpResponse.json({ data: 'ok' })
            }
            return HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })
          }),
        )
        setUnauthorizedHandler(async () => 'new-token')

        // When
        const result = await apiRequest<{ data: string }>({
          method: 'GET',
          path: TEST_PATH,
          accessToken: 'stale-token',
        })

        // Then
        expect(result).toEqual({ data: 'ok' })
        expect(callCount).toBe(2)
      })
    })
  })

  describe('given a registered unauthorized handler that resolves to null', () => {
    describe('when apiRequest gets a 401', () => {
      it('then it rejects with the original 401 AppError', async () => {
        // Given
        let callCount = 0
        server.use(
          http.get(TEST_URL, () => {
            callCount += 1
            return HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })
          }),
        )
        setUnauthorizedHandler(async () => null)

        // When
        const result = await apiRequest({ method: 'GET', path: TEST_PATH }).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.status).toBe(401)
          expect(result.code).toBe('UNAUTHORIZED')
        }
        expect(callCount).toBe(1)
      })
    })
  })

  describe('given no unauthorized handler is registered', () => {
    describe('when apiRequest gets a 401', () => {
      it('then it rejects immediately, same as the existing 401 behavior', async () => {
        // Given
        let callCount = 0
        server.use(
          http.get(TEST_URL, () => {
            callCount += 1
            return HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })
          }),
        )

        // When
        const result = await apiRequest({ method: 'GET', path: TEST_PATH }).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        expect(callCount).toBe(1)
      })
    })
  })

  describe('given a registered unauthorized handler that resolves to a new access token', () => {
    describe('when the first attempt gets a 401 and the retried request also gets a 401', () => {
      it('then it rejects with the retried response\'s own 401 AppError, not a third attempt', async () => {
        // Given
        let callCount = 0
        server.use(
          http.get(TEST_URL, () => {
            callCount += 1
            return HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })
          }),
        )
        setUnauthorizedHandler(async () => 'new-token')

        // When
        const result = await apiRequest({
          method: 'GET',
          path: TEST_PATH,
          accessToken: 'stale-token',
        }).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.status).toBe(401)
          expect(result.code).toBe('UNAUTHORIZED')
        }
        expect(callCount).toBe(2)
      })
    })
  })

  describe('given skipUnauthorizedRetry is true even though a handler is registered', () => {
    describe('when apiRequest gets a 401', () => {
      it('then the handler is never called and the original 401 is thrown', async () => {
        // Given
        let callCount = 0
        server.use(
          http.get(TEST_URL, () => {
            callCount += 1
            return HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })
          }),
        )
        let handlerCalled = false
        setUnauthorizedHandler(async () => {
          handlerCalled = true
          return 'new-token'
        })

        // When
        const result = await apiRequest({
          method: 'GET',
          path: TEST_PATH,
          skipUnauthorizedRetry: true,
        }).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        expect(handlerCalled).toBe(false)
        expect(callCount).toBe(1)
      })
    })
  })

  describe('given suppressErrorLog is true', () => {
    describe('when apiRequest gets a non-2xx response', () => {
      it('then it rejects with the AppError but never calls logger.error', async () => {
        // Given
        server.use(
          http.get(TEST_URL, () => HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })),
        )
        const errorSpy = vi.spyOn(logger, 'error')

        // When
        const result = await apiRequest({
          method: 'GET',
          path: TEST_PATH,
          suppressErrorLog: true,
        }).catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        expect(errorSpy).not.toHaveBeenCalled()

        errorSpy.mockRestore()
      })
    })
  })

  describe('given suppressErrorLog is not set', () => {
    describe('when apiRequest gets a non-2xx response', () => {
      it('then it calls logger.error, same as the existing behavior', async () => {
        // Given
        server.use(
          http.get(TEST_URL, () => HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })),
        )
        const errorSpy = vi.spyOn(logger, 'error')

        // When
        await apiRequest({ method: 'GET', path: TEST_PATH }).catch((error: unknown) => error)

        // Then
        expect(errorSpy).toHaveBeenCalledTimes(1)

        errorSpy.mockRestore()
      })
    })
  })
})
