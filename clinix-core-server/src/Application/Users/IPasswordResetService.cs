using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

/// <summary>
/// Password reset use case: whoever may create/act on a given role (per
/// <see cref="ClinixCore.Domain.Users.UserRoleHierarchy"/>) may also reset that role's password -
/// the same reasoning as <see cref="IUserDeactivationService"/>, without creation's own
/// one-time/mode gates. Self-reset is never allowed. Sets the target's password to a fixed,
/// documented value and flags it as requiring a real change before it can do anything else. When
/// the acting user is an Admin resetting another Admin's password, <paramref name="currentPassword"/>
/// is required and verified against the acting user's own stored password hash - see
/// <see cref="UserActionTargetResolver"/>; ignored for every other role pair. Implemented by
/// <see cref="PasswordResetService"/>.
/// </summary>
public interface IPasswordResetService
{
    Task<PasswordResetResponse> ResetPasswordAsync(
        Guid targetUserId,
        Guid actingUserId,
        Role actingUserRole,
        string? currentPassword,
        CancellationToken cancellationToken);
}
