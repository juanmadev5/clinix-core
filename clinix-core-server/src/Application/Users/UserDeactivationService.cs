using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Users;

/// <summary>
/// Enforces who may deactivate/reactivate which account: the same role-pair hierarchy account
/// creation uses (<see cref="UserRoleHierarchy"/>) - sys_admin over admin/medic, admin over
/// admin/medic/reception/display, medic over special - but without creation's own one-time-ever
/// (sys_admin) or "no admin exists anywhere" (medic) gates, since those are about which NEW
/// account may come into existence, not about who may act on one that already exists. An acting
/// user is never allowed to deactivate/reactivate their own account, regardless of role, so nobody
/// can lock themselves out - or redundantly act on themselves - with no one else able to fix it;
/// that self-check runs before the target is even resolved. Admin-on-admin additionally requires
/// step-up re-authentication - see <see cref="UserActionTargetResolver"/>.
/// </summary>
public sealed class UserDeactivationService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IAuditLogger auditLogger) : IUserDeactivationService
{
    public async Task<UserAccountStatusResponse> DeactivateUserAsync(
        Guid targetUserId,
        Guid actingUserId,
        Role actingUserRole,
        string? currentPassword,
        CancellationToken cancellationToken)
    {
        var targetUser = await ResolvePermittedTargetAsync(targetUserId, actingUserId, actingUserRole, currentPassword, cancellationToken);

        if (!targetUser.IsActive)
        {
            throw new UserAlreadyDeactivatedException();
        }

        targetUser.Deactivate();
        await userRepository.UpdateAsync(targetUser, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.UserDeactivated, actingUserId, actingUserRole, targetUser.Id, AuditTargetTypes.User));

        return ToResponse(targetUser);
    }

    public async Task<UserAccountStatusResponse> ReactivateUserAsync(
        Guid targetUserId,
        Guid actingUserId,
        Role actingUserRole,
        string? currentPassword,
        CancellationToken cancellationToken)
    {
        var targetUser = await ResolvePermittedTargetAsync(targetUserId, actingUserId, actingUserRole, currentPassword, cancellationToken);

        if (targetUser.IsActive)
        {
            throw new UserAlreadyActiveException();
        }

        targetUser.Reactivate();
        await userRepository.UpdateAsync(targetUser, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.UserReactivated, actingUserId, actingUserRole, targetUser.Id, AuditTargetTypes.User));

        return ToResponse(targetUser);
    }

    private Task<User> ResolvePermittedTargetAsync(
        Guid targetUserId,
        Guid actingUserId,
        Role actingUserRole,
        string? currentPassword,
        CancellationToken cancellationToken) =>
        UserActionTargetResolver.ResolvePermittedTargetAsync(
            userRepository,
            passwordHasher,
            targetUserId,
            actingUserId,
            actingUserRole,
            currentPassword,
            static () => new UserStatusChangeNotAllowedException(),
            cancellationToken);

    private static UserAccountStatusResponse ToResponse(User user) =>
        new(user.Id, user.FirstName, user.LastName, user.Email, user.Role, user.IsActive);
}
