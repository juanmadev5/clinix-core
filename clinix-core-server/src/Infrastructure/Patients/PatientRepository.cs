using ClinixCore.Domain.Patients;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.Patients;

public sealed class PatientRepository(ClinixCoreDbContext dbContext) : IPatientRepository
{
    /// <summary>
    /// Persists a new <see cref="Patient"/>. Throws <see cref="PatientDocumentIdAlreadyRegisteredException"/>
    /// not only when a pre-check already found a conflicting document id, but also when two
    /// concurrent registrations race past that pre-check and the case-insensitive unique index
    /// rejects this one at the database - the Postgres-specific exception type never leaves this
    /// method.
    /// </summary>
    public async Task AddAsync(Patient patient, CancellationToken cancellationToken)
    {
        await dbContext.Patients.AddAsync(patient, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueDocumentIdViolation(exception))
        {
            throw new PatientDocumentIdAlreadyRegisteredException();
        }
    }

    private static bool IsUniqueDocumentIdViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    public async Task<bool> ExistsByNormalizedDocumentIdAsync(string normalizedDocumentId, CancellationToken cancellationToken) =>
        await dbContext.Patients.AnyAsync(patient => patient.DocumentId.ToLower() == normalizedDocumentId, cancellationToken);

    public async Task<Patient?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await dbContext.Patients.SingleOrDefaultAsync(patient => patient.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Patient>> FindByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken cancellationToken) =>
        await dbContext.Patients.Where(patient => ids.Contains(patient.Id)).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Patient>> ListAsync(int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.Patients
            .OrderByDescending(patient => patient.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(CancellationToken cancellationToken) =>
        await dbContext.Patients.CountAsync(cancellationToken);
}
