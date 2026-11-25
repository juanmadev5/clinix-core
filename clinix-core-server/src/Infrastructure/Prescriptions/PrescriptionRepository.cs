using ClinixCore.Domain.Prescriptions;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.Prescriptions;

public sealed class PrescriptionRepository(ClinixCoreDbContext dbContext) : IPrescriptionRepository
{
    public async Task AddAsync(Prescription prescription, CancellationToken cancellationToken)
    {
        await dbContext.Prescriptions.AddAsync(prescription, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Prescription>> ListByPatientAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.Prescriptions
            .Where(prescription => prescription.PatientId == patientId)
            .OrderByDescending(prescription => prescription.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountByPatientAsync(Guid patientId, CancellationToken cancellationToken) =>
        await dbContext.Prescriptions.CountAsync(prescription => prescription.PatientId == patientId, cancellationToken);
}
