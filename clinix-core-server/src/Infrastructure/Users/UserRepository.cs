using ClinixCore.Domain;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.Users;

public sealed class UserRepository(ClinixCoreDbContext dbContext) : IUserRepository
{
    public async Task<User?> FindByEmailAsync(string email, CancellationToken cancellationToken) =>
        await dbContext.Users.SingleOrDefaultAsync(user => user.Email == email, cancellationToken);

    public async Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await dbContext.Users.SingleOrDefaultAsync(user => user.Id == id, cancellationToken);

    public async Task<IReadOnlyList<User>> FindByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken cancellationToken) =>
        await dbContext.Users.Where(user => ids.Contains(user.Id)).ToListAsync(cancellationToken);

    /// <summary>
    /// Persists a new <see cref="User"/>. Throws <see cref="EmailAlreadyRegisteredException"/> not
    /// only when a pre-check already found a conflicting email, but also when two concurrent
    /// creations race past that pre-check and the unique-email constraint rejects this one at the
    /// database - the Postgres-specific exception type never leaves this method.
    /// </summary>
    public async Task AddAsync(User user, CancellationToken cancellationToken)
    {
        await dbContext.Users.AddAsync(user, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueEmailViolation(exception))
        {
            throw new EmailAlreadyRegisteredException();
        }
    }

    private static bool IsUniqueEmailViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    public async Task<bool> ExistsByRoleAsync(Role role, CancellationToken cancellationToken) =>
        await dbContext.Users.AnyAsync(user => user.Role == role, cancellationToken);

    public async Task<bool> ExistsAnyExceptRoleAsync(Role excludedRole, CancellationToken cancellationToken) =>
        await dbContext.Users.AnyAsync(user => user.Role != excludedRole, cancellationToken);

    /// <summary>
    /// Persists changes to <paramref name="user"/>. The entity is expected to already be tracked
    /// by this same <see cref="ClinixCoreDbContext"/> instance (fetched via
    /// <see cref="FindByIdAsync"/> within the same request's unit of work), so its mutated
    /// properties are picked up without an explicit attach.
    /// </summary>
    public async Task UpdateAsync(User user, CancellationToken cancellationToken) =>
        await dbContext.SaveChangesAsync(cancellationToken);

    /// <summary>
    /// Ordered alphabetically by last/first name rather than by creation time, since "created_at"
    /// is a DB-managed audit column intentionally left unmapped on <see cref="User"/> (see
    /// UserEntityConfiguration) - there's no domain-level creation timestamp to sort by.
    /// </summary>
    public async Task<IReadOnlyList<User>> ListAsync(UserListFilter filter, int page, int pageSize, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.Users, filter)
            .OrderBy(user => user.LastName)
            .ThenBy(user => user.FirstName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(UserListFilter filter, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.Users, filter).CountAsync(cancellationToken);

    private static IQueryable<User> ApplyFilter(IQueryable<User> users, UserListFilter filter)
    {
        if (filter.Role is { } role)
        {
            users = users.Where(user => user.Role == role);
        }

        if (filter.IsActive is { } isActive)
        {
            users = users.Where(user => user.IsActive == isActive);
        }

        if (filter.CreatedBy is { } createdBy)
        {
            users = users.Where(user => user.CreatedBy == createdBy);
        }

        if (filter.HasConsultingRoomNumber is { } hasConsultingRoomNumber)
        {
            users = users.Where(user => (user.ConsultingRoomNumber != null) == hasConsultingRoomNumber);
        }

        return users;
    }
}
