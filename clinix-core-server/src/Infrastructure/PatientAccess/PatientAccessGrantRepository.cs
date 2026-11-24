using ClinixCore.Domain.PatientAccess;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.PatientAccess;

public sealed class PatientAccessGrantRepository(ClinixCoreDbContext dbContext) : IPatientAccessGrantRepository
{
    /// <summary>
    /// Persists a new <see cref="PatientAccessGrant"/>. Idempotent by design: silently no-ops,
    /// rather than throwing, when the unique (patient_id, grantee_user_id) constraint rejects it -
    /// whether PatientAccessGrantService's own pre-check already found the grant, or a concurrent
    /// request won the race after that check passed. Unlike every other AddAsync in this project
    /// (e.g. PatientRepository's document id, UserRepository's email), a repeated grant for the
    /// same pair is never an error condition here - see IPatientAccessGrantRepository.
    /// </summary>
    public async Task AddAsync(PatientAccessGrant grant, CancellationToken cancellationToken)
    {
        await dbContext.PatientAccessGrants.AddAsync(grant, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueGrantViolation(exception))
        {
            // The rejected entity would otherwise stay tracked as "Added" on this DbContext
            // instance, which would re-attempt the same failed insert on a later SaveChangesAsync
            // call within the same unit of work.
            dbContext.Entry(grant).State = EntityState.Detached;
        }
    }

    private static bool IsUniqueGrantViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    public async Task<bool> RemoveAsync(Guid patientId, Guid granteeUserId, CancellationToken cancellationToken)
    {
        var deletedRowCount = await dbContext.PatientAccessGrants
            .Where(grant => grant.PatientId == patientId && grant.GranteeUserId == granteeUserId)
            .ExecuteDeleteAsync(cancellationToken);

        return deletedRowCount > 0;
    }

    public async Task<PatientAccessGrant?> FindAsync(Guid patientId, Guid granteeUserId, CancellationToken cancellationToken) =>
        await dbContext.PatientAccessGrants
            .SingleOrDefaultAsync(grant => grant.PatientId == patientId && grant.GranteeUserId == granteeUserId, cancellationToken);

    public async Task<IReadOnlyList<PatientAccessGrant>> ListByPatientAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken) =>
        await dbContext.PatientAccessGrants
            .Where(grant => grant.PatientId == patientId)
            .OrderByDescending(grant => grant.GrantedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountByPatientAsync(Guid patientId, CancellationToken cancellationToken) =>
        await dbContext.PatientAccessGrants.CountAsync(grant => grant.PatientId == patientId, cancellationToken);
}
