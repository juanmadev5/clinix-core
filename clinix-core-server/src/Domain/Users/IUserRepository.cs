namespace ClinixCore.Domain.Users;

/// <summary>
/// Persistence port for <see cref="User"/>.
/// </summary>
public interface IUserRepository
{
    Task<User?> FindByEmailAsync(string email, CancellationToken cancellationToken);

    /// <summary>
    /// Finds a user by id, or null if none exists. Backs resolving a médico-scoped path parameter
    /// (e.g. schedule/specialty-enablement configuration) to an actual account and its role.
    /// </summary>
    Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Persists a new <see cref="User"/>. The caller already assigned its id - see <see cref="User"/>.
    /// Throws <see cref="EmailAlreadyRegisteredException"/> if the email turns out to already be
    /// registered, including the case where a concurrent request won the race after the caller's
    /// own pre-check already passed.
    /// </summary>
    Task AddAsync(User user, CancellationToken cancellationToken);

    /// <summary>
    /// Whether any user with the given role exists. Backs the medic→special rule in
    /// UserCreationService: medic may only create a special while no admin account exists anywhere.
    /// </summary>
    Task<bool> ExistsByRoleAsync(Role role, CancellationToken cancellationToken);

    /// <summary>
    /// Whether any user whose role isn't <paramref name="excludedRole"/> exists. Backs sys_admin's
    /// one-time-use rule in UserCreationService: passing <see cref="Role.SysAdmin"/> answers
    /// "has the initial admin/medic account already been created by someone".
    /// </summary>
    Task<bool> ExistsAnyExceptRoleAsync(Role excludedRole, CancellationToken cancellationToken);
}
