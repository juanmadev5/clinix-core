using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Auth;

/// <summary>
/// See <see cref="IChangePasswordService"/>.
/// </summary>
public sealed class ChangePasswordService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IRefreshTokenStore refreshTokenStore,
    IAuditLogger auditLogger) : IChangePasswordService
{
    public async Task ChangePasswordAsync(Guid actingUserId, ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        // The acting user id always comes from an already-validated JWT whose live status was
        // just re-checked by the account-status gate, so a missing row here is unreachable in
        // practice - kept as a boundary check rather than an assumption, per this project's error
        // handling conventions.
        var actingUser = await userRepository.FindByIdAsync(actingUserId, cancellationToken)
            ?? throw new UserNotFoundException();

        if (!passwordHasher.Matches(request.CurrentPassword, actingUser.PasswordHash))
        {
            throw new InvalidCredentialsException();
        }

        actingUser.CompletePasswordChange(passwordHasher.Hash(request.NewPassword));
        await userRepository.UpdateAsync(actingUser, cancellationToken);

        // Any refresh token issued before this change must stop working immediately, not keep
        // minting fresh access tokens for up to its full remaining lifetime.
        await refreshTokenStore.RevokeAllAsync(actingUserId, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.UserPasswordChanged, actingUserId, actingUser.Role, actingUserId, AuditTargetTypes.User));
    }
}
