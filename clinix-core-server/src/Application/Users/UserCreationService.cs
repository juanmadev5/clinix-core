using ClinixCore.Domain;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Users;

/// <summary>
/// Enforces the user-creation hierarchy: sys_admin creates exactly one initial admin/medic
/// account ever, admin creates medic/reception/display, and medic creates special only while no
/// admin account exists anywhere (institution mode is derived from that existence check, never a
/// separate settings table). The permission check always runs before the duplicate-email check,
/// so a rejection never reveals whether the requested email is already registered, which would
/// otherwise let an unauthorized caller enumerate registered emails.
/// </summary>
public sealed class UserCreationService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher) : IUserCreationService
{
    public async Task<CreateUserResponse> CreateUserAsync(
        CreateUserRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await EnsureCreationIsAllowedAsync(actingUserRole, request.Role, cancellationToken);

        var normalizedEmail = EmailNormalizer.Normalize(request.Email);
        var existingUser = await userRepository.FindByEmailAsync(normalizedEmail, cancellationToken);
        if (existingUser is not null)
        {
            throw new EmailAlreadyRegisteredException();
        }

        var newUser = new User(
            Guid.NewGuid(),
            normalizedEmail,
            passwordHasher.Hash(request.Password),
            request.Role,
            actingUserId);

        await userRepository.AddAsync(newUser, cancellationToken);

        return new CreateUserResponse(newUser.Id, newUser.Email, newUser.Role);
    }

    private async Task EnsureCreationIsAllowedAsync(Role actingUserRole, Role requestedRole, CancellationToken cancellationToken)
    {
        var isAllowed = actingUserRole switch
        {
            Role.SysAdmin => await CanSysAdminCreateAsync(requestedRole, cancellationToken),
            Role.Admin => requestedRole is Role.Medic or Role.Reception or Role.Display,
            Role.Medic => requestedRole == Role.Special && !await userRepository.ExistsByRoleAsync(Role.Admin, cancellationToken),
            _ => false
        };

        if (!isAllowed)
        {
            throw new UserCreationNotAllowedException();
        }
    }

    private async Task<bool> CanSysAdminCreateAsync(Role requestedRole, CancellationToken cancellationToken)
    {
        if (requestedRole is not (Role.Admin or Role.Medic))
        {
            return false;
        }

        var initialAccountAlreadyCreated = await userRepository.ExistsAnyExceptRoleAsync(Role.SysAdmin, cancellationToken);
        return !initialAccountAlreadyCreated;
    }
}
