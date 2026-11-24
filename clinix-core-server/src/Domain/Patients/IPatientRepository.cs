namespace ClinixCore.Domain.Patients;

/// <summary>
/// Persistence port for <see cref="Patient"/>.
/// </summary>
public interface IPatientRepository
{
    /// <summary>
    /// Persists a new <see cref="Patient"/>. The caller already assigned its id - see
    /// <see cref="Patient"/>. Unlike Users/Specialties, there is no uniqueness constraint here - two
    /// patients can share the same full name - so there is nothing to reject at this boundary.
    /// </summary>
    Task AddAsync(Patient patient, CancellationToken cancellationToken);

    /// <summary>
    /// Finds a patient by id, or null if none exists. Nothing in this feature's own scope calls
    /// this yet - it is the trivial, obviously-needed lookup turno booking will use later to
    /// validate that a patient id it was given actually exists.
    /// </summary>
    Task<Patient?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of patients, most recently registered first.
    /// </summary>
    Task<IReadOnlyList<Patient>> ListAsync(int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of patients, backing the paginated list's total-count/total-pages.
    /// </summary>
    Task<int> CountAsync(CancellationToken cancellationToken);
}
