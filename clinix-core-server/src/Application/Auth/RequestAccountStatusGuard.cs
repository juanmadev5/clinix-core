using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Auth;

/// <summary>
/// See <see cref="IRequestAccountStatusGuard"/>.
/// </summary>
public sealed class RequestAccountStatusGuard(IUserRepository userRepository) : IRequestAccountStatusGuard
{
    public async Task EnsureRequestIsAllowedAsync(Guid userId, bool isExemptFromPasswordChangeGate, CancellationToken cancellationToken)
    {
        var user = await userRepository.FindByIdAsync(userId, cancellationToken);

        // A valid JWT's subject should always resolve - accounts are never hard-deleted - but a
        // missing user is treated the same as a deactivated one as a safe-by-default fallback.
        if (user is null || !user.IsActive)
        {
            throw new AccountDeactivatedException();
        }

        if (user.MustChangePassword && !isExemptFromPasswordChangeGate)
        {
            throw new PasswordChangeRequiredException();
        }
    }
}
