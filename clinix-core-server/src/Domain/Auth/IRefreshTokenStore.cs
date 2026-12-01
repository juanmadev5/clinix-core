namespace ClinixCore.Domain.Auth;

/// <summary>
/// An issued or rotated refresh-token session: the opaque token value a client holds, and when it
/// stops being valid.
/// </summary>
public sealed record RefreshTokenIssuedToken(Guid UserId, string Token, DateTimeOffset ExpiresAt);

/// <summary>
/// Port to the server-side refresh-token session store - Redis, via Infrastructure's
/// RedisRefreshTokenStore. Domain/Application never see a raw Redis key/value shape, only this
/// interface and the opaque token string it hands back.
/// </summary>
public interface IRefreshTokenStore
{
    /// <summary>
    /// Starts a brand-new session for <paramref name="userId"/> - called once per login, never as
    /// part of a rotation.
    /// </summary>
    Task<RefreshTokenIssuedToken> IssueAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Validates <paramref name="refreshToken"/> and, if it's the session's current token, rotates
    /// it to a new one atomically. Throws <see cref="RefreshTokenInvalidException"/> if it doesn't
    /// resolve to a live session, or <see cref="RefreshTokenReusedException"/> if it resolves to a
    /// session whose current token is a different value (this one has already been rotated away).
    /// </summary>
    Task<RefreshTokenIssuedToken> RotateAsync(string refreshToken, CancellationToken cancellationToken);

    /// <summary>
    /// Ends the session <paramref name="refreshToken"/> belongs to, if any. Idempotent: returns the
    /// session's user id if a live session was actually found and ended, or null if there was
    /// nothing to end (already logged out, expired, never valid, or the presented secret doesn't
    /// match the session's current one).
    /// </summary>
    Task<Guid?> RevokeAsync(string refreshToken, CancellationToken cancellationToken);

    /// <summary>
    /// Ends every session <paramref name="userId"/> currently has, regardless of which refresh
    /// token each one holds - used when a credential change (password change/reset) must
    /// invalidate every refresh token issued before it, not just the one presented in the current
    /// request.
    /// </summary>
    Task RevokeAllAsync(Guid userId, CancellationToken cancellationToken);
}
