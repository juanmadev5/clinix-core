using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

/// <summary>
/// Read-only query path over user accounts, scoped by privacy rather than just permission: admin
/// sees every account; sys_admin sees only accounts it itself created; medic sees only the
/// special accounts it itself created. Which roles may call this at all is narrowed further at
/// UsersController's own <c>[Authorize(Roles = "...")]</c> (reception/display/special never reach
/// this service). Implemented by <see cref="UserListingService"/>.
/// </summary>
public interface IUserListingService
{
    Task<PagedResponse<UserListItemResponse>> ListUsersAsync(
        Guid actingUserId,
        Role actingUserRole,
        Role? roleFilter,
        bool? isActiveFilter,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
