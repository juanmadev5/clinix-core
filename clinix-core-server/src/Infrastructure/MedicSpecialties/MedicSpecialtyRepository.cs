using ClinixCore.Domain.MedicSpecialties;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.MedicSpecialties;

public sealed class MedicSpecialtyRepository(ClinixCoreDbContext dbContext) : IMedicSpecialtyRepository
{
    public async Task ReplaceSpecialtiesAsync(Guid medicId, IReadOnlyList<MedicSpecialty> specialties, CancellationToken cancellationToken)
    {
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        await dbContext.MedicSpecialties
            .Where(medicSpecialty => medicSpecialty.MedicId == medicId)
            .ExecuteDeleteAsync(cancellationToken);

        if (specialties.Count > 0)
        {
            await dbContext.MedicSpecialties.AddRangeAsync(specialties, cancellationToken);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<MedicSpecialty>> GetSpecialtiesAsync(Guid medicId, CancellationToken cancellationToken) =>
        await dbContext.MedicSpecialties
            .Where(medicSpecialty => medicSpecialty.MedicId == medicId)
            .ToListAsync(cancellationToken);
}
