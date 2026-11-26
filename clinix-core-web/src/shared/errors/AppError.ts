export interface AppErrorFieldError {
  field: string
  message: string
}

/**
 * Normalized shape every API call (mock today, a real fetch later) surfaces to feature code -
 * mirrors clinix-core-server's RFC 7807 ProblemDetails response: a stable, machine-readable
 * `code` the UI can branch on, plus the per-field errors a validation failure carries.
 */
export interface AppError {
  code: string
  message: string
  status: number
  fieldErrors?: AppErrorFieldError[]
}

export function isAppError(value: unknown): value is AppError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value &&
    'status' in value
  )
}
