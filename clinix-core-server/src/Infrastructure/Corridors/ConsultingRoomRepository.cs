using ClinixCore.Domain.Corridors;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.Corridors;

public sealed class ConsultingRoomRepository(ClinixCoreDbContext dbContext) : IConsultingRoomRepository
{
    /// <summary>
    /// Persists a new <see cref="ConsultingRoom"/>. Throws
    /// <see cref="ConsultingRoomNumberAlreadyRegisteredException"/> not only when a pre-check
    /// already found a conflicting number, but also when two concurrent creations race past that
    /// pre-check and the institution-wide unique index on <c>number</c> rejects this one at the
    /// database - the Postgres-specific exception type never leaves this method.
    /// </summary>
    public async Task AddAsync(ConsultingRoom consultingRoom, CancellationToken cancellationToken)
    {
        await dbContext.ConsultingRooms.AddAsync(consultingRoom, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueNumberViolation(exception))
        {
            throw new ConsultingRoomNumberAlreadyRegisteredException();
        }
    }

    private static bool IsUniqueNumberViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    public async Task<bool> ExistsByNumberAsync(int number, CancellationToken cancellationToken) =>
        await dbContext.ConsultingRooms.AnyAsync(consultingRoom => consultingRoom.Number == number, cancellationToken);

    public async Task<IReadOnlyList<ConsultingRoom>> ListByCorridorAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.ConsultingRooms
            .Where(consultingRoom => consultingRoom.CorridorId == corridorId)
            .OrderBy(consultingRoom => consultingRoom.Number)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountByCorridorAsync(Guid corridorId, CancellationToken cancellationToken) =>
        await dbContext.ConsultingRooms.CountAsync(consultingRoom => consultingRoom.CorridorId == corridorId, cancellationToken);
}
