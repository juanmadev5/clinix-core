using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Auth;

/// <summary>
/// See <see cref="IRefreshTokenService"/>.
/// </summary>
public sealed class RefreshTokenService(
    IRefreshTokenStore refreshTokenStore,
    IUserRepository userRepository,
    ITokenIssuer tokenIssuer,
    IAuditLogger auditLogger) : IRefreshTokenService
{
    public async Task<AuthenticationResult> RefreshAsync(string refreshToken, CancellationToken cancellationToken)
    {
        RefreshTokenIssuedToken rotated;
        try
        {
            rotated = await refreshTokenStore.RotateAsync(refreshToken, cancellationToken);
        }
        catch (RefreshTokenReusedException reusedException)
        {
            // Reuse detection is rare, not a hot path, so it's worth the extra lookup to carry the
            // actor's role on a security event a sys_admin would use to triage possible token theft.
            var reusingUser = await userRepository.FindByIdAsync(reusedException.UserId, cancellationToken);
            auditLogger.LogAction(new AuditEvent(
                AuditActions.RefreshTokenReuseDetected, reusedException.UserId, reusingUser?.Role, TargetId: null, TargetType: null));
            throw;
        }

        // A deactivated account's refresh-token session must stop minting access tokens
        // immediately, not just at its next login - the same live, per-request re-check every
        // other authenticated endpoint already gets from AccountStatusAuthorizationFilter, which
        // this endpoint bypasses entirely (it must keep working with an access token that has
        // already expired).
        var user = await userRepository.FindByIdAsync(rotated.UserId, cancellationToken);
        if (user is null || !user.IsActive)
        {
            throw new AccountDeactivatedException();
        }

        var accessToken = tokenIssuer.Issue(user);
        return new AuthenticationResult(accessToken, rotated.Token, rotated.ExpiresAt, user.MustChangePassword);
    }

    public async Task LogoutAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var revokedUserId = await refreshTokenStore.RevokeAsync(refreshToken, cancellationToken);
        if (revokedUserId is not null)
        {
            auditLogger.LogAction(new AuditEvent(AuditActions.LogoutSucceeded, revokedUserId, ActorRole: null, TargetId: null, TargetType: null));
        }
    }
}
