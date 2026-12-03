// Forces Node's own `fetch`/`FormData`/`File` globals for this file instead of jsdom's (the
// default per `vite.config.ts`) - jsdom's `FormData`/`File` implementations don't stream
// correctly through Node's `undici`-based `fetch`, causing a spurious
// `RequestContentLengthMismatchError` on the multipart-body test below. Nothing else in this file
// touches the DOM, so the environment switch is safe.
// @vitest-environment node
import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { isAppError } from '../errors/AppError'
import { logger } from '../lib/logger'
import { API_BASE_URL } from './apiConfig'
import { apiRequest, setApiErrorListener, setUnauthorizedHandler } from './httpClient'

const TEST_PATH = '/api/v1/test-resource'
const TEST_URL = `${API_BASE_URL}${TEST_PATH}`
const UNAUTHORIZED_BODY = { title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  setUnauthorizedHandler(null)
  setApiErrorListener(null)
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

describe('apiRequest - FormData body', () => {
  describe('given a FormData body (a file upload)', () => {
    it('then it sends the FormData as-is and never sets a Content-Type header itself', async () => {
      // Given
      let capturedContentType: string | null = null
      let receivedFileName: string | undefined
      server.use(
        http.post(TEST_URL, async ({ request }) => {
          capturedContentType = request.headers.get('Content-Type')
          const body = await request.formData()
          const file = body.get('file')
          receivedFileName = file instanceof File ? file.name : undefined
          return HttpResponse.json({ data: 'ok' }, { status: 201 })
        }),
      )
      const formData = new FormData()
      formData.set('file', new File(['study result'], 'study.pdf', { type: 'application/pdf' }))

      // When
      const result = await apiRequest<{ data: string }>({
        method: 'POST',
        path: TEST_PATH,
        body: formData,
        accessToken: 'fake-token',
      })

      // Then
      expect(result).toEqual({ data: 'ok' })
      expect(capturedContentType).toMatch(/^multipart\/form-data/)
      expect(receivedFileName).toBe('study.pdf')
    })
  })

  describe('given a FormData body and a registered unauthorized handler that resolves to a new access token', () => {
    describe('when the first attempt gets a 401', () => {
      it('then the retry still carries the file under the "file" field, with the new bearer token', async () => {
        // Given
        let callCount = 0
        let retryAuthorization: string | null = null
        let retryFileName: string | undefined
        server.use(
          http.post(TEST_URL, async ({ request }) => {
            callCount += 1
            if (callCount === 1) {
              return HttpResponse.json(UNAUTHORIZED_BODY, { status: 401 })
            }
            retryAuthorization = request.headers.get('Authorization')
            const body = await request.formData()
            const file = body.get('file')
            retryFileName = file instanceof File ? file.name : undefined
            return HttpResponse.json({ data: 'ok' }, { status: 201 })
          }),
        )
        setUnauthorizedHandler(async () => 'new-token')
        const formData = new FormData()
        formData.set('file', new File(['study result'], 'study.pdf', { type: 'application/pdf' }))

        // When
        const result = await apiRequest<{ data: string }>({
          method: 'POST',
          path: TEST_PATH,
          body: formData,
          accessToken: 'stale-token',
        })

        // Then
        expect(result).toEqual({ data: 'ok' })
        expect(callCount).toBe(2)
        expect(retryAuthorization).toBe('Bearer new-token')
        expect(retryFileName).toBe('study.pdf')
      })
    })
  })

  describe('given a plain object body, same as every other existing caller', () => {
    it('then it still JSON-stringifies the body and sets the JSON Content-Type', async () => {
      // Given
      let capturedContentType: string | null = null
      let capturedBody: unknown
      server.use(
        http.post(TEST_URL, async ({ request }) => {
          capturedContentType = request.headers.get('Content-Type')
          capturedBody = await request.json()
          return HttpResponse.json({ data: 'ok' })
        }),
      )

      // When
      await apiRequest({ method: 'POST', path: TEST_PATH, body: { name: 'Ada' } })

      // Then
      expect(capturedContentType).toBe('application/json')
      expect(capturedBody).toEqual({ name: 'Ada' })
    })
  })
})

describe('apiRequest - API error listener', () => {
  describe('given a registered API error listener', () => {
    describe('when apiRequest gets a non-2xx response', () => {
      it('then the listener receives the same AppError the caller is rejected with', async () => {
        // Given
        server.use(
          http.get(TEST_URL, () =>
            HttpResponse.json({ title: 'Change required.', status: 403, code: 'PASSWORD_CHANGE_REQUIRED' }, { status: 403 }),
          ),
        )
        const listener = vi.fn()
        setApiErrorListener(listener)

        // When
        const result = await apiRequest({ method: 'GET', path: TEST_PATH, suppressErrorLog: true }).catch(
          (error: unknown) => error,
        )

        // Then
        expect(listener).toHaveBeenCalledTimes(1)
        expect(listener).toHaveBeenCalledWith(result)
      })
    })

    describe('when apiRequest succeeds', () => {
      it('then the listener is never called', async () => {
        // Given
        server.use(http.get(TEST_URL, () => HttpResponse.json({ ok: true })))
        const listener = vi.fn()
        setApiErrorListener(listener)

        // When
        await apiRequest({ method: 'GET', path: TEST_PATH })

        // Then
        expect(listener).not.toHaveBeenCalled()
      })
    })
  })
})
