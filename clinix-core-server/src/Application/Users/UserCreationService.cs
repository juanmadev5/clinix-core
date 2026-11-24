using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Users;

/// <summary>
/// Enforces the user-creation hierarchy: sys_admin creates exactly one initial admin/medic
/// account ever, admin creates admin/medic/reception/display, and medic creates special only
/// while no admin account exists anywhere (institution mode is derived from that existence check,
/// never a separate settings table). The permission check always runs before the duplicate-email check,
/// so a rejection never reveals whether the requested email is already registered, which would
/// otherwise let an unauthorized caller enumerate registered emails.
/// </summary>
public sealed class UserCreationService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IAuditLogger auditLogger) : IUserCreationService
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
            request.FirstName.Trim(),
            request.LastName.Trim(),
            normalizedEmail,
            passwordHasher.Hash(request.Password),
            request.Role,
            actingUserId,
            isActive: true);

        await userRepository.AddAsync(newUser, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.UserCreated, actingUserId, actingUserRole, newUser.Id, AuditTargetTypes.User));

        return new CreateUserResponse(newUser.Id, newUser.FirstName, newUser.LastName, newUser.Email, newUser.Role);
    }

    /// <summary>
    /// Layers this use case's own extra gates on top of the base <see cref="UserRoleHierarchy"/>
    /// pair check: sys_admin may only create the initial admin/medic account once, ever, anywhere;
    /// medic may only create special while no admin account exists anywhere (independent mode).
    /// Neither gate applies once the hierarchy check itself already rejects the pair, so neither
    /// repository check runs for a combination that was never allowed in the first place.
    /// </summary>
    private async Task EnsureCreationIsAllowedAsync(Role actingUserRole, Role requestedRole, CancellationToken cancellationToken)
    {
        if (!UserRoleHierarchy.CanActOnRole(actingUserRole, requestedRole))
        {
            throw new UserCreationNotAllowedException();
        }

        var isAllowed = actingUserRole switch
        {
            Role.SysAdmin => !await userRepository.ExistsAnyExceptRoleAsync(Role.SysAdmin, cancellationToken),
            Role.Medic => !await userRepository.ExistsByRoleAsync(Role.Admin, cancellationToken),
            _ => true
        };

        if (!isAllowed)
        {
            throw new UserCreationNotAllowedException();
        }
    }
}
