const JWT_SEGMENT_COUNT = 3
const PAYLOAD_SEGMENT_INDEX = 1

function base64UrlToBase64(base64Url: string): string {
  return base64Url.replace(/-/g, '+').replace(/_/g, '/')
}

/**
 * Decodes a JWT's payload segment without verifying its signature - this app never needs to
 * verify a token client-side (the issuing server already did), only to read its claims for
 * display/route-guard purposes. Returns null for anything that isn't a well-formed JWT.
 */
export function decodeJwtPayload<TPayload>(token: string): TPayload | null {
  const segments = token.split('.')
  if (segments.length !== JWT_SEGMENT_COUNT) {
    return null
  }

  try {
    const base64 = base64UrlToBase64(segments[PAYLOAD_SEGMENT_INDEX])
    const decodedBytes = atob(base64)
    const utf8Json = decodeURIComponent(
      decodedBytes
        .split('')
        .map((byteCharacter) => `%${byteCharacter.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )
    return JSON.parse(utf8Json) as TPayload
  } catch {
    return null
  }
}
