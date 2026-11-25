namespace ClinixCore.Domain.Prescriptions;

/// <summary>
/// Persistence port for <see cref="Prescription"/>. Append-only, matching the entity itself -
/// there is deliberately no update/delete method here; a correction is a new prescription, not an
/// edit of an existing one. No single-prescription lookup is exposed either, since nothing in this
/// feature's own scope needs one yet - add it if a future caller actually does, rather than ahead
/// of need.
/// </summary>
public interface IPrescriptionRepository
{
    /// <summary>
    /// Persists a new <see cref="Prescription"/>. The caller already assigned its id - see
    /// <see cref="Prescription"/>.
    /// </summary>
    Task AddAsync(Prescription prescription, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of a patient's prescriptions, most recently created first.
    /// </summary>
    Task<IReadOnlyList<Prescription>> ListByPatientAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of prescriptions for a patient, backing the paginated list's
    /// total-count/total-pages.
    /// </summary>
    Task<int> CountByPatientAsync(Guid patientId, CancellationToken cancellationToken);
}
