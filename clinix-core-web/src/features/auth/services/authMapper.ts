import { decodeJwtPayload } from '../../../shared/lib/jwt'
import type { AuthSession, AuthenticatedUser, LoginResponseDto, Role } from '../types/auth.types'
import { extractEmailClaim, extractRoleClaim, extractUserIdClaim } from './jwtClaims'

const KNOWN_ROLES: readonly Role[] = [
  'SysAdmin',
  'Admin',
  'Medic',
  'Special',
  'Reception',
  'Display',
]

function isKnownRole(value: string): value is Role {
  return (KNOWN_ROLES as readonly string[]).includes(value)
}

/**
 * Converts the backend's wire-format login response into the session view model the rest of
 * the auth feature renders - the login response body itself carries only the access token, so
 * the authenticated user's email/role are derived from that token's own claims.
 */
export function mapLoginResponseToSession(response: LoginResponseDto): AuthSession {
  const payload = decodeJwtPayload<Record<string, unknown>>(response.access_token)
  const role = payload ? extractRoleClaim(payload) : null
  const email = payload ? extractEmailClaim(payload) : null
  const userId = payload ? extractUserIdClaim(payload) : null

  if (!email || !role || !isKnownRole(role) || !userId) {
    throw new Error('Received an access token with no recognizable id/email/role claim.')
  }

  const user: AuthenticatedUser = { id: userId, email, role }
  return { user, accessToken: response.access_token }
}
