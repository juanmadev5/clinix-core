import type { AppError, AppErrorFieldError } from '../errors/AppError'
import { UNKNOWN_ERROR_CODE } from '../errors/errorCodes'
import { logger } from '../lib/logger'
import { API_BASE_URL } from './apiConfig'
import type { ProblemDetailsBodyDto } from './problemDetails'

/** clinix-core-server attaches this to every response, generating one if the caller didn't send
 * one - see `CorrelationIdMiddleware`. Read back here so a client-side error log for a failed
 * request can be traced to the exact backend request that caused it. */
const CORRELATION_ID_HEADER = 'X-Correlation-Id'
const JSON_CONTENT_TYPE = 'application/json'
const NO_CONTENT_STATUS = 204
const UNAUTHORIZED_STATUS = 401

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

interface ApiRequestOptions {
  method: HttpMethod
  path: string
  /** A plain object is JSON-stringified as usual. A `FormData` instance (e.g. a file upload) is
   * passed straight to `fetch` instead - see `performFetch`/`buildRequestHeaders` below for the
   * branch that skips both the stringification and the `Content-Type` header for it. */
  body?: unknown
  /** Set once a feature needs an authenticated call - the client never reaches into the auth
   * store itself, so `shared/` stays free of any dependency on `features/`. */
  accessToken?: string
  /** Opts this call out of the 401-retry dance below - the auth feature's own login/refresh/logout
   * calls set this, since a failed login is a normal invalid-credentials rejection (not a stale
   * token), and letting a failed refresh retry itself would race the one-shot refresh-token
   * rotation `clinix-core-server` enforces. */
  skipUnauthorizedRetry?: boolean
  /** Opts this call out of the `logger.error` call below for a non-2xx response - set by a caller
   * whose own failure is an expected, benign outcome rather than an application error (e.g. a
   * silent session-restore's refresh call getting a 401 just means "not logged in"). The returned
   * `AppError` is unaffected either way; this only changes whether the failure is logged as an
   * error. */
  suppressErrorLog?: boolean
}

/**
 * Resolves a fresh access token after a 401, or `null` if no session could be restored. Injected
 * by the auth feature rather than imported directly, so `shared/` never depends on `features/`.
 */
type UnauthorizedHandler = () => Promise<string | null>

let unauthorizedHandler: UnauthorizedHandler | null = null

/**
 * Registers (or clears, via `null`) the handler `apiRequest` calls on a 401 response, to attempt
 * a single refresh-and-retry before giving up. Mounted/unmounted once by the auth feature's own
 * session-lifecycle hook - see `features/auth/hooks/useSessionLifecycle.ts`.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

/**
 * Notified of every normalized non-2xx response, after the 401 refresh-and-retry dance - lets a
 * feature react app-wide to a cross-cutting error code (e.g. the auth feature routing to the
 * change-password screen on `PASSWORD_CHANGE_REQUIRED`) without `shared/` knowing any feature's
 * codes. Purely an observer: the caller still receives the same rejected `AppError`.
 */
type ApiErrorListener = (appError: AppError) => void

let apiErrorListener: ApiErrorListener | null = null

/** Registers (or clears, via `null`) the single app-wide {@link ApiErrorListener}. */
export function setApiErrorListener(listener: ApiErrorListener | null): void {
  apiErrorListener = listener
}

function buildFieldErrors(problemDetails: ProblemDetailsBodyDto): AppErrorFieldError[] | undefined {
  if (!problemDetails.errors) {
    return undefined
  }
  return problemDetails.errors.map((fieldError) => ({
    field: fieldError.field,
    message: fieldError.message,
  }))
}

async function readProblemDetails(response: Response): Promise<ProblemDetailsBodyDto | null> {
  try {
    return (await response.json()) as ProblemDetailsBodyDto
  } catch {
    return null
  }
}

async function toAppErrorFromResponse(response: Response, suppressErrorLog: boolean | undefined): Promise<AppError> {
  const correlationId = response.headers.get(CORRELATION_ID_HEADER)
  const problemDetails = await readProblemDetails(response)

  const appError: AppError = {
    code: problemDetails?.code ?? UNKNOWN_ERROR_CODE,
    message: problemDetails?.title ?? 'Something went wrong.',
    status: response.status,
    fieldErrors: problemDetails ? buildFieldErrors(problemDetails) : undefined,
  }

  const logDetails = { status: response.status, code: appError.code, correlationId }
  if (suppressErrorLog) {
    logger.debug('API request failed (expected, benign outcome)', logDetails)
  } else {
    logger.error('API request failed', logDetails)
  }
  return appError
}

function buildRequestHeaders(accessToken: string | undefined, isFormDataBody: boolean): Record<string, string> {
  const headers: Record<string, string> = {}
  // A `FormData` body must never get an explicit `Content-Type` - the browser sets its own,
  // including the `multipart/form-data; boundary=...` value `fetch` generates for this exact
  // payload, which this code has no way to reproduce itself.
  if (!isFormDataBody) {
    headers['Content-Type'] = JSON_CONTENT_TYPE
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }
  return headers
}

/** `undefined` passes straight through (no body at all); a `FormData` body is handed to `fetch`
 * as-is; anything else is JSON-stringified, same as every existing caller before this function
 * existed. */
function buildRequestBody(body: unknown): BodyInit | undefined {
  if (body === undefined) {
    return undefined
  }
  if (body instanceof FormData) {
    return body
  }
  return JSON.stringify(body)
}

/** Issues the actual `fetch` call, normalizing a network-level failure into an `AppError` - shared
 * by both the original attempt and the one-shot 401 retry below, so either can swap in a fresh
 * access token without duplicating this normalization. */
async function performFetch(options: ApiRequestOptions, accessTokenOverride?: string): Promise<Response> {
  const isFormDataBody = options.body instanceof FormData
  try {
    return await fetch(`${API_BASE_URL}${options.path}`, {
      method: options.method,
      headers: buildRequestHeaders(accessTokenOverride ?? options.accessToken, isFormDataBody),
      body: buildRequestBody(options.body),
      // The refresh-token cookie is HttpOnly and scoped to the backend's own /api/v1/auth path -
      // this app's JS never reads or sends it explicitly, the browser only attaches/accepts it
      // when every request (not just the auth endpoints) opts in via `credentials: 'include'`.
      credentials: 'include',
    })
  } catch (networkError) {
    logger.error('API request could not be sent', networkError)
    const unreachableError: AppError = {
      code: UNKNOWN_ERROR_CODE,
      message: 'Could not reach the server.',
      status: 0,
    }
    throw unreachableError
  }
}

async function resolveResponseBody<TResponseBody>(
  response: Response,
  suppressErrorLog: boolean | undefined,
): Promise<TResponseBody> {
  if (!response.ok) {
    const appError = await toAppErrorFromResponse(response, suppressErrorLog)
    apiErrorListener?.(appError)
    throw appError
  }

  if (response.status === NO_CONTENT_STATUS) {
    return undefined as TResponseBody
  }

  try {
    return (await response.json()) as TResponseBody
  } catch (parseError) {
    logger.error('API response body could not be parsed as JSON', parseError)
    const malformedBodyError: AppError = {
      code: UNKNOWN_ERROR_CODE,
      message: 'Received an unexpected response from the server.',
      status: response.status,
    }
    throw malformedBodyError
  }
}

/**
 * The single place a raw `fetch` call's response/network failure gets caught and normalized into
 * an `AppError` - every feature's real service implementation goes through this, never `fetch`
 * directly, so a hook/component only ever handles one error shape (`AppError`) regardless of
 * whether the failure was an HTTP error status, a malformed body, or a network failure.
 *
 * A `401` retries exactly once: if an unauthorized handler is registered (and this call didn't
 * opt out via `skipUnauthorizedRetry`), it's given a chance to refresh the session and hand back
 * a new access token, which the original request is then replayed with. Falls through to the
 * normal error-throwing behavior if no handler is registered, the call opted out, or the handler
 * couldn't produce a new token.
 */
export async function apiRequest<TResponseBody>(options: ApiRequestOptions): Promise<TResponseBody> {
  const response = await performFetch(options)

  const handler = unauthorizedHandler
  if (response.status === UNAUTHORIZED_STATUS && !options.skipUnauthorizedRetry && handler) {
    const newAccessToken = await handler()
    if (newAccessToken) {
      const retryResponse = await performFetch(options, newAccessToken)
      return resolveResponseBody<TResponseBody>(retryResponse, options.suppressErrorLog)
    }
  }

  return resolveResponseBody<TResponseBody>(response, options.suppressErrorLog)
}
