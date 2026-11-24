using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

/// <summary>
/// Account deactivation/reactivation use case: whoever may create a given role is also whoever
/// may deactivate/reactivate an account of that role, per <see cref="UserRoleHierarchy"/> -
/// without creation's own one-time/mode gates, since those are about which NEW account may come
/// into existence, not about acting on one that already exists. Self-deactivation/reactivation is
/// never allowed. When the acting user is an Admin acting on another Admin account,
/// <paramref name="currentPassword"/> is required and verified against the acting user's own
/// stored password hash - see <see cref="UserActionTargetResolver"/>; ignored for every other
/// role pair. Implemented by <see cref="UserDeactivationService"/>.
/// </summary>
public interface IUserDeactivationService
{
    Task<UserAccountStatusResponse> DeactivateUserAsync(
        Guid targetUserId,
        Guid actingUserId,
        Role actingUserRole,
        string? currentPassword,
        CancellationToken cancellationToken);

    Task<UserAccountStatusResponse> ReactivateUserAsync(
        Guid targetUserId,
        Guid actingUserId,
        Role actingUserRole,
        string? currentPassword,
        CancellationToken cancellationToken);
}
