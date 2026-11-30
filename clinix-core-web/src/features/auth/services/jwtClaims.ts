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
