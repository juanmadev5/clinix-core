using ClinixCore.Domain.Patients;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.Patients;

public sealed class PatientRepository(ClinixCoreDbContext dbContext) : IPatientRepository
{
    public async Task AddAsync(Patient patient, CancellationToken cancellationToken)
    {
        await dbContext.Patients.AddAsync(patient, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<Patient?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await dbContext.Patients.SingleOrDefaultAsync(patient => patient.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Patient>> ListAsync(int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.Patients
            .OrderByDescending(patient => patient.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(CancellationToken cancellationToken) =>
        await dbContext.Patients.CountAsync(cancellationToken);
}
