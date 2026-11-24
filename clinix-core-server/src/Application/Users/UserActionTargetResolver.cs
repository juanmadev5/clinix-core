using ClinixCore.Domain;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Users;

/// <summary>
/// Shared "may the acting user act on this already-existing target account" resolution, used by
/// both account deactivation/reactivation and password reset: self-action is never allowed, and
/// the acting role must outrank the target's role per <see cref="UserRoleHierarchy"/>. The caller
/// supplies the exception to throw on a permission failure, since each use case raises its own
/// distinct exception type/message for it; a missing target always raises
/// <see cref="UserNotFoundException"/>, shared verbatim by both. Also enforces step-up
/// re-authentication when both the acting and target roles are Admin: the acting admin must
/// resubmit their own current password, verified against their own stored hash, before the action
/// proceeds - closing the gap where a stolen/leaked admin bearer token alone would otherwise be
/// enough to instantly act on another admin account, a capability that used to be sys_admin-only.
/// </summary>
public static class UserActionTargetResolver
{
    public static async Task<User> ResolvePermittedTargetAsync(
        IUserRepository userRepository,
        IPasswordHasher passwordHasher,
        Guid targetUserId,
        Guid actingUserId,
        Role actingUserRole,
        string? currentPassword,
        Func<Exception> createPermissionDeniedException,
        CancellationToken cancellationToken)
    {
        if (targetUserId == actingUserId)
        {
            throw createPermissionDeniedException();
        }

        var targetUser = await userRepository.FindByIdAsync(targetUserId, cancellationToken);

        // The hierarchy/permission check is evaluated before the not-found branch below whenever
        // the fetch actually carries enough information to decide it (the target was found) -
        // the same permission-before-existence discipline as MedicAccessGuard, applied to the one
        // case this resolver can apply it to: unlike MedicAccessGuard's self-contained check (no
        // database access needed at all), a role-pair check here can only be evaluated once the
        // target's own role is known, so the fetch itself can't be deferred past it.
        if (targetUser is not null && !UserRoleHierarchy.CanActOnRole(actingUserRole, targetUser.Role))
        {
            throw createPermissionDeniedException();
        }

        if (targetUser is null)
        {
            throw new UserNotFoundException();
        }

        if (RequiresStepUpReauthentication(actingUserRole, targetUser.Role))
        {
            await EnsureCurrentPasswordVerifiedAsync(userRepository, passwordHasher, actingUserId, currentPassword, cancellationToken);
        }

        return targetUser;
    }

    private static bool RequiresStepUpReauthentication(Role actingUserRole, Role targetUserRole) =>
        actingUserRole == Role.Admin && targetUserRole == Role.Admin;

    private static async Task EnsureCurrentPasswordVerifiedAsync(
        IUserRepository userRepository,
        IPasswordHasher passwordHasher,
        Guid actingUserId,
        string? currentPassword,
        CancellationToken cancellationToken)
    {
        // A missing currentPassword is rejected identically to a wrong one - both ultimately mean
        // "the acting admin didn't prove they still hold their own password" - the same
        // non-enumeration discipline AuthenticationService already applies to an unknown email vs.
        // a wrong password, rather than inventing a separate "missing field" error for this case.
        if (string.IsNullOrEmpty(currentPassword))
        {
            throw new InvalidCredentialsException();
        }

        // The acting user's own id always comes from an already-validated JWT, so a missing row
        // here is unreachable in practice - kept as a boundary check rather than an assumption,
        // the same reasoning ChangePasswordService applies to its own acting-user lookup.
        var actingUser = await userRepository.FindByIdAsync(actingUserId, cancellationToken)
            ?? throw new UserNotFoundException();

        if (!passwordHasher.Matches(currentPassword, actingUser.PasswordHash))
        {
            throw new InvalidCredentialsException();
        }
    }
}
