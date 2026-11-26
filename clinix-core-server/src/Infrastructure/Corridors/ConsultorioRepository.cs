using ClinixCore.Domain.Corridors;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.Corridors;

public sealed class ConsultorioRepository(ClinixCoreDbContext dbContext) : IConsultorioRepository
{
    /// <summary>
    /// Persists a new <see cref="Consultorio"/>. Throws
    /// <see cref="ConsultorioNumberAlreadyRegisteredException"/> not only when a pre-check already
    /// found a conflicting number, but also when two concurrent creations race past that pre-check
    /// and the institution-wide unique index on <c>number</c> rejects this one at the database -
    /// the Postgres-specific exception type never leaves this method.
    /// </summary>
    public async Task AddAsync(Consultorio consultorio, CancellationToken cancellationToken)
    {
        await dbContext.Consultorios.AddAsync(consultorio, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueNumberViolation(exception))
        {
            throw new ConsultorioNumberAlreadyRegisteredException();
        }
    }

    private static bool IsUniqueNumberViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    public async Task<bool> ExistsByNumberAsync(int number, CancellationToken cancellationToken) =>
        await dbContext.Consultorios.AnyAsync(consultorio => consultorio.Number == number, cancellationToken);

    public async Task<IReadOnlyList<Consultorio>> ListByCorridorAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.Consultorios
            .Where(consultorio => consultorio.CorridorId == corridorId)
            .OrderBy(consultorio => consultorio.Number)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountByCorridorAsync(Guid corridorId, CancellationToken cancellationToken) =>
        await dbContext.Consultorios.CountAsync(consultorio => consultorio.CorridorId == corridorId, cancellationToken);
}
