/**
 * clinix-core-server's per-field validation failure entry, nested under a ProblemDetails
 * response's `errors` extension (see `ValidationExceptionHandler`/`ValidationFieldError` in
 * clinix-core-server/src/Api/ErrorHandling/).
 */
export interface ProblemDetailsFieldErrorDto {
  field: string
  message: string
}

/**
 * clinix-core-server's RFC 7807 ProblemDetails error body - hand-written rather than taken from
 * the generated `components['schemas']['ProblemDetails']` type, since that type only models the
 * RFC 7807 base fields and not this backend's own `code`/`errors` extensions (every exception
 * handler under clinix-core-server/src/Api/ErrorHandling/ adds these via `ProblemDetails.Extensions`,
 * which the OpenAPI schema generator doesn't see).
 */
export interface ProblemDetailsBodyDto {
  title?: string | null
  status?: number | string | null
  code?: string
  errors?: ProblemDetailsFieldErrorDto[]
}
