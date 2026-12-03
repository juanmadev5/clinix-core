// clinix-core-server's JwtTokenIssuer assigns claims using the long-form System.Security.Claims
// ClaimTypes.* constants. System.IdentityModel.Tokens.Jwt's JwtSecurityTokenHandler shortens the
// well-known ones to their standard short JWT names when writing the token ("role" for
// ClaimTypes.Role, "email" for ClaimTypes.Email). Confirmed 2026-11-28 against a real login
// response's decoded payload: it carries exactly "role" and "email" as short claim names, so the
// short name is checked first. The long-form URI is still checked as a fallback in case a future
// backend change (or a differently-configured token handler) ever reverts to writing the long
// form - using ClaimTypes.Role/ClaimTypes.Email's actual URIs, not the wrong ws/2005 one this used
// to have.
const ROLE_CLAIM_KEYS = ['role', 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
const EMAIL_CLAIM_KEYS = [
  'email',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
]
// clinix-core-server's JwtTokenIssuer also assigns ClaimTypes.NameIdentifier (the acting user's own
// id - needed so a médico self-configuring their own schedule/specialties knows their own id without
// a separate lookup). Per the same JwtSecurityTokenHandler short-name mapping already confirmed for
// "role"/"email" above, the well-known long-form NameIdentifier URI shortens to "nameid" - the short
// name is checked first, with the long-form URI kept as a fallback for the same reason as above.
// Unlike role/email, this specific short name hasn't yet been confirmed against a real decoded
// token from a live backend - flagged for live verification.
const USER_ID_CLAIM_KEYS = ['nameid', 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier']

export type JwtClaimsPayload = Record<string, unknown>

function readStringClaim(payload: JwtClaimsPayload, claimKeys: readonly string[]): string | null {
  for (const claimKey of claimKeys) {
    const claimValue = payload[claimKey]
    if (typeof claimValue === 'string') {
      return claimValue
    }
  }
  return null
}

export function extractRoleClaim(payload: JwtClaimsPayload): string | null {
  return readStringClaim(payload, ROLE_CLAIM_KEYS)
}

export function extractEmailClaim(payload: JwtClaimsPayload): string | null {
  return readStringClaim(payload, EMAIL_CLAIM_KEYS)
}

export function extractUserIdClaim(payload: JwtClaimsPayload): string | null {
  return readStringClaim(payload, USER_ID_CLAIM_KEYS)
}

/** `exp` (expiration time, seconds since epoch) is a registered JWT claim name per RFC 7519 with
 * no alternate/long-form spelling, unlike the claims above - a single key read is enough. Used to
 * schedule a proactive refresh before the access token actually expires. */
export function extractExpClaim(payload: JwtClaimsPayload): number | null {
  const exp = payload.exp
  return typeof exp === 'number' ? exp : null
}
