using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

/// <summary>
/// User-creation use case enforcing the role-based account-creation hierarchy: sys_admin creates
/// exactly one initial admin/medic account ever, admin creates medic/reception/display, and medic
/// creates special only while no admin account exists anywhere. Implemented by
/// <see cref="UserCreationService"/>.
/// </summary>
public interface IUserCreationService
{
    Task<CreateUserResponse> CreateUserAsync(
        CreateUserRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);
}
