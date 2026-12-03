/**
 * Normalizes an integer field (int32 or int64) the OpenAPI schema generator types as
 * `number | string` - it widens every integer that way even though clinix-core-server's real
 * runtime response always serializes a plain JSON number - into a plain `number`, defensively
 * handling the numeric-string case either way. Shared by every mapper that reads such a field, so
 * this normalization lives in one place.
 */
export function toOpenApiInteger(value: number | string): number {
  if (typeof value === 'string') {
    return Number.parseInt(value, 10)
  }
  return value
}
