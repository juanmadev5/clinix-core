using ClinixCore.Domain.Specialties;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.Specialties;

public sealed class SpecialtyRepository(ClinixCoreDbContext dbContext) : ISpecialtyRepository
{
    /// <summary>
    /// Persists a new <see cref="Specialty"/>. Throws <see cref="SpecialtyNameAlreadyRegisteredException"/>
    /// not only when a pre-check already found a conflicting name, but also when two concurrent
    /// creations race past that pre-check and the case-insensitive unique index rejects this one at
    /// the database - the Postgres-specific exception type never leaves this method.
    /// </summary>
    public async Task AddAsync(Specialty specialty, CancellationToken cancellationToken)
    {
        await dbContext.Specialties.AddAsync(specialty, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueNameViolation(exception))
        {
            throw new SpecialtyNameAlreadyRegisteredException();
        }
    }

    private static bool IsUniqueNameViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    public async Task<bool> ExistsByNormalizedNameAsync(string normalizedName, CancellationToken cancellationToken) =>
        await dbContext.Specialties.AnyAsync(specialty => specialty.Name.ToLower() == normalizedName, cancellationToken);

    public async Task<IReadOnlyList<Specialty>> ListAsync(int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.Specialties
            .OrderBy(specialty => specialty.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(CancellationToken cancellationToken) =>
        await dbContext.Specialties.CountAsync(cancellationToken);

    public async Task<IReadOnlyList<Specialty>> FindByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken cancellationToken) =>
        await dbContext.Specialties.Where(specialty => ids.Contains(specialty.Id)).ToListAsync(cancellationToken);
}
