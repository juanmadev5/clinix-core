using ClinixCore.Domain.Corridors;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.Corridors;

public sealed class CorridorRepository(ClinixCoreDbContext dbContext) : ICorridorRepository
{
    public async Task AddAsync(Corridor corridor, CancellationToken cancellationToken)
    {
        await dbContext.Corridors.AddAsync(corridor, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<Corridor?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await dbContext.Corridors.SingleOrDefaultAsync(corridor => corridor.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Corridor>> ListAsync(int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.Corridors
            .OrderBy(corridor => corridor.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(CancellationToken cancellationToken) =>
        await dbContext.Corridors.CountAsync(cancellationToken);
}
