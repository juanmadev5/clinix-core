using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Users;

/// <summary>
/// Read-only query path over user accounts, distinct from <see cref="UserCreationService"/> and
/// <see cref="UserDeactivationService"/>, which mutate accounts rather than list them.
/// </summary>
public sealed class UserListingService(IUserRepository userRepository) : IUserListingService
{
    public async Task<PagedResponse<UserListItemResponse>> ListUsersAsync(
        Guid actingUserId,
        Role actingUserRole,
        Role? roleFilter,
        bool? isActiveFilter,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var filter = BuildVisibilityScopedFilter(actingUserId, actingUserRole, roleFilter, isActiveFilter);

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var users = await userRepository.ListAsync(filter, safePage, safePageSize, cancellationToken);
        var totalCount = await userRepository.CountAsync(filter, cancellationToken);

        var items = users.Select(ToResponse).ToList();

        return new PagedResponse<UserListItemResponse>(items, safePage, safePageSize, totalCount);
    }

    /// <summary>
    /// Narrows the listing to exactly what the acting role is allowed to see - a privacy
    /// restriction, not just a permission check: admin sees every account, unrestricted by who
    /// created it; sys_admin sees only accounts it itself created (<c>created_by</c> = its own id)
    /// - at most one in practice under the one-time-account rule, but enforced here as a general
    /// created-by filter, not a hardcoded "at most one" check; medic sees only the special
    /// accounts it itself created. A medic-supplied <paramref name="roleFilter"/> other than
    /// Special is deliberately overridden rather than combined, since Special is the only role a
    /// medic can ever be shown - any other requested role would only ever match zero rows anyway.
    /// </summary>
    private static UserListFilter BuildVisibilityScopedFilter(
        Guid actingUserId, Role actingUserRole, Role? roleFilter, bool? isActiveFilter) =>
        actingUserRole switch
        {
            Role.Admin => new UserListFilter(roleFilter, isActiveFilter, CreatedBy: null, HasConsultingRoomNumber: null),
            Role.SysAdmin => new UserListFilter(roleFilter, isActiveFilter, CreatedBy: actingUserId, HasConsultingRoomNumber: null),
            Role.Medic => new UserListFilter(Role.Special, isActiveFilter, CreatedBy: actingUserId, HasConsultingRoomNumber: null),
            _ => throw new InvalidOperationException(
                $"Role '{actingUserRole}' is never allowed to list user accounts - UsersController's own [Authorize] should have already rejected this request.")
        };

    private static UserListItemResponse ToResponse(User user) =>
        new(user.Id, user.FirstName, user.LastName, user.Email, user.Role, user.IsActive, user.CreatedBy);
}
