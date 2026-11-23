using ClinixCore.Domain.MedicSchedules;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.MedicSchedules;

public sealed class MedicScheduleRepository(ClinixCoreDbContext dbContext) : IMedicScheduleRepository
{
    public async Task ReplaceScheduleAsync(Guid medicId, IReadOnlyList<MedicScheduleBlock> blocks, CancellationToken cancellationToken)
    {
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        await dbContext.MedicScheduleBlocks
            .Where(block => block.MedicId == medicId)
            .ExecuteDeleteAsync(cancellationToken);

        if (blocks.Count > 0)
        {
            await dbContext.MedicScheduleBlocks.AddRangeAsync(blocks, cancellationToken);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<MedicScheduleBlock>> GetScheduleAsync(Guid medicId, CancellationToken cancellationToken) =>
        await dbContext.MedicScheduleBlocks
            .Where(block => block.MedicId == medicId)
            .ToListAsync(cancellationToken);
}
