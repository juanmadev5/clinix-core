namespace ClinixCore.Domain.PatientMedicalBackground;

/// <summary>
/// Persistence port for <see cref="PatientMedicalBackgroundEntry"/>.
/// </summary>
public interface IPatientMedicalBackgroundRepository
{
    /// <summary>
    /// Persists a new <see cref="PatientMedicalBackgroundEntry"/>. The caller already assigned its
    /// id - see <see cref="PatientMedicalBackgroundEntry"/>.
    /// </summary>
    Task AddAsync(PatientMedicalBackgroundEntry entry, CancellationToken cancellationToken);

    /// <summary>
    /// Finds an entry by id, or null if none exists.
    /// </summary>
    Task<PatientMedicalBackgroundEntry?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of a patient's entries, most recently created first. Includes inactive
    /// entries only when <paramref name="includeInactive"/> is true.
    /// </summary>
    Task<IReadOnlyList<PatientMedicalBackgroundEntry>> ListByPatientAsync(
        Guid patientId,
        bool includeInactive,
        int page,
        int pageSize,
        CancellationToken cancellationToken);

    /// <summary>
    /// Total number of entries matching the same <paramref name="includeInactive"/> filter as
    /// <see cref="ListByPatientAsync"/>, backing the paginated list's total-count/total-pages.
    /// </summary>
    Task<int> CountByPatientAsync(Guid patientId, bool includeInactive, CancellationToken cancellationToken);

    /// <summary>
    /// Persists changes to a previously-fetched (via <see cref="FindByIdAsync"/>, same unit of
    /// work) <see cref="PatientMedicalBackgroundEntry"/> - backs deactivation.
    /// </summary>
    Task UpdateAsync(PatientMedicalBackgroundEntry entry, CancellationToken cancellationToken);
}
