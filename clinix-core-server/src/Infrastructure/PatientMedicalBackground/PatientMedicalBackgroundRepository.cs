using ClinixCore.Domain.PatientMedicalBackground;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.PatientMedicalBackground;

public sealed class PatientMedicalBackgroundRepository(ClinixCoreDbContext dbContext) : IPatientMedicalBackgroundRepository
{
    public async Task AddAsync(PatientMedicalBackgroundEntry entry, CancellationToken cancellationToken)
    {
        await dbContext.PatientMedicalBackgroundEntries.AddAsync(entry, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<PatientMedicalBackgroundEntry?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await dbContext.PatientMedicalBackgroundEntries.SingleOrDefaultAsync(entry => entry.Id == id, cancellationToken);

    public async Task<IReadOnlyList<PatientMedicalBackgroundEntry>> ListByPatientAsync(
        Guid patientId,
        bool includeInactive,
        int page,
        int pageSize,
        CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.PatientMedicalBackgroundEntries, patientId, includeInactive)
            .OrderByDescending(entry => entry.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountByPatientAsync(Guid patientId, bool includeInactive, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.PatientMedicalBackgroundEntries, patientId, includeInactive).CountAsync(cancellationToken);

    /// <summary>
    /// Persists changes to <paramref name="entry"/>. The entity is expected to already be tracked
    /// by this same <see cref="ClinixCoreDbContext"/> instance (fetched via
    /// <see cref="FindByIdAsync"/> within the same request's unit of work), so its mutated
    /// properties are picked up without an explicit attach.
    /// </summary>
    public async Task UpdateAsync(PatientMedicalBackgroundEntry entry, CancellationToken cancellationToken) =>
        await dbContext.SaveChangesAsync(cancellationToken);

    private static IQueryable<PatientMedicalBackgroundEntry> ApplyFilter(IQueryable<PatientMedicalBackgroundEntry> entries, Guid patientId, bool includeInactive)
    {
        var filteredEntries = entries.Where(entry => entry.PatientId == patientId);

        if (!includeInactive)
        {
            filteredEntries = filteredEntries.Where(entry => entry.IsActive);
        }

        return filteredEntries;
    }
}
