import type { AuthenticatedUser } from '../types/auth.types'

const MOCK_JWT_HEADER = { alg: 'none', typ: 'JWT' }
const MOCK_SIGNATURE_SEGMENT = 'mock-signature'

function base64UrlEncode(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Builds a JWT-shaped (unsigned) fake access token for the mock auth service - carries the
 * email/role claims under the same short names `authMapper`'s decoder reads, so the mapping
 * logic exercised here is the exact one a real token will go through later.
 */
export function createMockAccessToken(user: AuthenticatedUser): string {
  const headerSegment = base64UrlEncode(JSON.stringify(MOCK_JWT_HEADER))
  const payloadSegment = base64UrlEncode(JSON.stringify({ email: user.email, role: user.role }))
  return `${headerSegment}.${payloadSegment}.${MOCK_SIGNATURE_SEGMENT}`
}
