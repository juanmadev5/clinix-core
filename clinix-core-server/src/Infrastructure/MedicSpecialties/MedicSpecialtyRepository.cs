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

    public async Task<MedicSpecialty?> FindByMedicAndSpecialtyAsync(Guid medicId, Guid specialtyId, CancellationToken cancellationToken) =>
        await dbContext.MedicSpecialties
            .SingleOrDefaultAsync(medicSpecialty => medicSpecialty.MedicId == medicId && medicSpecialty.SpecialtyId == specialtyId, cancellationToken);

    public async Task<IReadOnlyList<Guid>> ListMedicIdsBySpecialtyAsync(Guid specialtyId, int page, int pageSize, CancellationToken cancellationToken) =>
        await ActiveMedicSpecialties(specialtyId)
            .OrderBy(medicSpecialty => medicSpecialty.MedicId)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(medicSpecialty => medicSpecialty.MedicId)
            .ToListAsync(cancellationToken);

    public async Task<int> CountMedicsBySpecialtyAsync(Guid specialtyId, CancellationToken cancellationToken) =>
        await ActiveMedicSpecialties(specialtyId).CountAsync(cancellationToken);

    /// <summary>
    /// Enablement rows for <paramref name="specialtyId"/>, excluding any médico whose account has
    /// since been deactivated - a deactivated médico must never show up as bookable, even though
    /// their enablement row itself isn't deleted.
    /// </summary>
    private IQueryable<MedicSpecialty> ActiveMedicSpecialties(Guid specialtyId) =>
        dbContext.MedicSpecialties
            .Where(medicSpecialty => medicSpecialty.SpecialtyId == specialtyId
                && dbContext.Users.Any(user => user.Id == medicSpecialty.MedicId && user.IsActive));
}
