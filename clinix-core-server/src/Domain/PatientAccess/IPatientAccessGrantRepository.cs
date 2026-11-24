namespace ClinixCore.Domain.PatientAccess;

/// <summary>
/// Persistence port for <see cref="PatientAccessGrant"/>.
/// </summary>
public interface IPatientAccessGrantRepository
{
    /// <summary>
    /// Persists a new grant. Idempotent by design: if a grant for this (<see
    /// cref="PatientAccessGrant.PatientId"/>, <see cref="PatientAccessGrant.GranteeUserId"/>) pair
    /// already exists - including one that won a concurrent race against this call, after the
    /// caller's own pre-check already passed - this is a silent no-op rather than an error. Unlike
    /// every other unique-constraint violation in this project, a repeated grant for the same pair
    /// is never a failure condition.
    /// </summary>
    Task AddAsync(PatientAccessGrant grant, CancellationToken cancellationToken);

    /// <summary>
    /// Deletes the grant for this (patientId, granteeUserId) pair, if any. A no-op, not an error,
    /// when none exists - revoking already-absent access reaches the same end state either way.
    /// Returns whether a row actually existed and was deleted, so a caller (e.g. audit logging)
    /// can tell an actual revocation apart from a no-op.
    /// </summary>
    Task<bool> RemoveAsync(Guid patientId, Guid granteeUserId, CancellationToken cancellationToken);

    /// <summary>
    /// Finds the grant for this (patientId, granteeUserId) pair, or null if none exists. Backs both
    /// the access-check (<see cref="PatientAccess.PatientAccessGrant"/> existing at all is the
    /// clinic-mode answer) and the grant-management idempotency decision above.
    /// </summary>
    Task<PatientAccessGrant?> FindAsync(Guid patientId, Guid granteeUserId, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of a patient's current access grants, most recently granted first.
    /// </summary>
    Task<IReadOnlyList<PatientAccessGrant>> ListByPatientAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of current access grants for a patient, backing the paginated list's
    /// total-count/total-pages.
    /// </summary>
    Task<int> CountByPatientAsync(Guid patientId, CancellationToken cancellationToken);
}
