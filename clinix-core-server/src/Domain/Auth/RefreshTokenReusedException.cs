namespace ClinixCore.Domain.Auth;

/// <summary>
/// Thrown when a refresh token that has already been rotated away is presented again - a replay
/// strong enough to treat as a possible theft of that token, not just an expired session. The
/// entire session is revoked as a result (see RedisRefreshTokenStore.RotateAsync), forcing a full
/// re-login even for whoever is still holding the legitimate, most recently rotated token - a
/// deliberate tradeoff that favors shutting down a possibly-stolen session over convenience for
/// its legitimate holder.
/// </summary>
public sealed class RefreshTokenReusedException(Guid userId) : Exception("This refresh token has already been used. The session has been revoked.")
{
    public Guid UserId { get; } = userId;
}
