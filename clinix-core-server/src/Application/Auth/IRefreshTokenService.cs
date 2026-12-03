namespace ClinixCore.Application.Auth;

/// <summary>
/// Background session renewal and logout, built on top of
/// <see cref="ClinixCore.Domain.Auth.IRefreshTokenStore"/>'s rotation/revocation primitives.
/// Implemented by <see cref="RefreshTokenService"/>.
/// </summary>
public interface IRefreshTokenService
{
    /// <summary>
    /// Rotates <paramref name="refreshToken"/> and mints a fresh access token for the session's
    /// user - the account's live <c>is_active</c> status is re-checked against the database the
    /// same way every other authenticated request already does, since a refresh deliberately
    /// bypasses the normal JWT-bearer pipeline (the whole point of this endpoint is to work with
    /// an already-expired access token).
    /// </summary>
    Task<AuthenticationResult> RefreshAsync(string refreshToken, CancellationToken cancellationToken);

    /// <summary>
    /// Ends the session <paramref name="refreshToken"/> belongs to. A no-op, not an error, if it
    /// doesn't resolve to a live session.
    /// </summary>
    Task LogoutAsync(string refreshToken, CancellationToken cancellationToken);
}
