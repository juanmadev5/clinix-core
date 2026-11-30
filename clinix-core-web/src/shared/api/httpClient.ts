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

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

interface ApiRequestOptions {
  method: HttpMethod
  path: string
  body?: unknown
  /** Set once a feature needs an authenticated call - the client never reaches into the auth
   * store itself, so `shared/` stays free of any dependency on `features/`. */
  accessToken?: string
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

async function toAppErrorFromResponse(response: Response): Promise<AppError> {
  const correlationId = response.headers.get(CORRELATION_ID_HEADER)
  const problemDetails = await readProblemDetails(response)

  const appError: AppError = {
    code: problemDetails?.code ?? UNKNOWN_ERROR_CODE,
    message: problemDetails?.title ?? 'Something went wrong.',
    status: response.status,
    fieldErrors: problemDetails ? buildFieldErrors(problemDetails) : undefined,
  }

  logger.error('API request failed', {
    status: response.status,
    code: appError.code,
    correlationId,
  })
  return appError
}

function buildRequestHeaders(accessToken: string | undefined): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': JSON_CONTENT_TYPE }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }
  return headers
}

/**
 * The single place a raw `fetch` call's response/network failure gets caught and normalized into
 * an `AppError`, per this project's API client convention - every feature's real service
 * implementation goes through this, never `fetch` directly, so a hook/component only ever
 * handles `AppError`.
 */
export async function apiRequest<TResponseBody>(options: ApiRequestOptions): Promise<TResponseBody> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${options.path}`, {
      method: options.method,
      headers: buildRequestHeaders(options.accessToken),
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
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

  if (!response.ok) {
    throw await toAppErrorFromResponse(response)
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
