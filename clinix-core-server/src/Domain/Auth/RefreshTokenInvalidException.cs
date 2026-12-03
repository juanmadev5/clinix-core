namespace ClinixCore.Domain.Auth;

/// <summary>
/// Thrown when a presented refresh token doesn't resolve to a live session at all - unknown,
/// malformed, already logged out, or past its own 7-day expiry. Deliberately a single outcome for
/// all of those: none should be distinguishable to a caller, the same non-enumeration precedent
/// this project's other auth exceptions already follow.
/// </summary>
public sealed class RefreshTokenInvalidException() : Exception("The refresh token is invalid or has expired.");
