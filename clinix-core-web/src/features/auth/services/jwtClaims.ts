// clinix-core-server's JwtTokenIssuer assigns claims using the long-form System.Security.Claims
// ClaimTypes.* constants. System.IdentityModel.Tokens.Jwt's JwtSecurityTokenHandler shortens the
// well-known ones to their standard short JWT names when writing the token ("role" for
// ClaimTypes.Role, "email" for ClaimTypes.Email) - this hasn't been confirmed against a live
// token yet (no real backend call is wired up in this slice), so both the short name and the
// long-form URI are checked defensively, in that order.
const ROLE_CLAIM_KEYS = ['role', 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role']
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
