using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Users;

/// <summary>
/// See <see cref="IPasswordResetService"/>. Also doubles as "unlock": calling this again on an
/// account that's already pending a change simply refreshes the reset timestamp and re-applies
/// the same fixed password, which is the intended recovery path - never rejected as a conflict.
/// Admin-on-admin additionally requires step-up re-authentication - see
/// <see cref="UserActionTargetResolver"/>.
/// </summary>
public sealed class PasswordResetService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IRefreshTokenStore refreshTokenStore,
    TimeProvider timeProvider,
    IAuditLogger auditLogger) : IPasswordResetService
{
    public async Task<PasswordResetResponse> ResetPasswordAsync(
        Guid targetUserId,
        Guid actingUserId,
        Role actingUserRole,
        string? currentPassword,
        CancellationToken cancellationToken)
    {
        var targetUser = await UserActionTargetResolver.ResolvePermittedTargetAsync(
            userRepository,
            passwordHasher,
            targetUserId,
            actingUserId,
            actingUserRole,
            currentPassword,
            static () => new UserPasswordResetNotAllowedException(),
            cancellationToken);

        var resetAt = timeProvider.GetUtcNow();
        targetUser.MarkPasswordReset(passwordHasher.Hash(PasswordResetDefaults.FixedResetPassword), resetAt);
        await userRepository.UpdateAsync(targetUser, cancellationToken);

        // Any refresh token issued before this reset must stop working immediately, not keep
        // minting fresh access tokens for up to its full remaining lifetime.
        await refreshTokenStore.RevokeAllAsync(targetUser.Id, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.UserPasswordReset, actingUserId, actingUserRole, targetUser.Id, AuditTargetTypes.User));

        return new PasswordResetResponse(targetUser.Id, targetUser.FirstName, targetUser.LastName, targetUser.Email, targetUser.Role, resetAt);
    }
}
