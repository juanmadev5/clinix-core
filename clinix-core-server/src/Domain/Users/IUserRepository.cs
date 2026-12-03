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
    /// Returns every existing user among <paramref name="ids"/>, each as its full <see cref="User"/>.
    /// Batches resolving several médico ids at once (e.g. médicos enabled for a specialty) into one
    /// query instead of one per id.
    /// </summary>
    Task<IReadOnlyList<User>> FindByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken cancellationToken);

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

    /// <summary>
    /// Persists changes to a previously-fetched (via <see cref="FindByIdAsync"/>, same unit of
    /// work) <see cref="User"/> - backs account deactivation/reactivation.
    /// </summary>
    Task UpdateAsync(User user, CancellationToken cancellationToken);

    /// <summary>
    /// Lists users matching <paramref name="filter"/>, paginated, ordered alphabetically by
    /// last/first name. Backs GET /api/v1/users and the corridor-eligible médico listing; any
    /// per-role visibility scoping is already baked into <paramref name="filter"/> by the caller,
    /// not decided here.
    /// </summary>
    Task<IReadOnlyList<User>> ListAsync(UserListFilter filter, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Counts users matching <paramref name="filter"/> - backs <see cref="ListAsync"/>'s callers'
    /// pagination envelope (<c>total_count</c>/<c>total_pages</c>).
    /// </summary>
    Task<int> CountAsync(UserListFilter filter, CancellationToken cancellationToken);
}
