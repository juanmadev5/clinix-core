import { isAppError } from './AppError'
import type { AppError } from './AppError'
import { UNKNOWN_ERROR_CODE } from './errorCodes'

/**
 * Normalizes any thrown value into an `AppError` - a service implementation should already throw
 * this exact shape (the API client wrapper guarantees it for every HTTP call), but a hook's catch
 * block can't fully trust that at the type level, so this is the one shared safety net every
 * feature's hooks fall back on.
 */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) {
    return error
  }
  return { code: UNKNOWN_ERROR_CODE, message: 'Something went wrong.', status: 0 }
}
