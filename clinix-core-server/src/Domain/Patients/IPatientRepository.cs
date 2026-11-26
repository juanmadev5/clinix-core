namespace ClinixCore.Domain.Patients;

/// <summary>
/// Persistence port for <see cref="Patient"/>.
/// </summary>
public interface IPatientRepository
{
    /// <summary>
    /// Persists a new <see cref="Patient"/>. The caller already assigned its id - see
    /// <see cref="Patient"/>. Two patients can share the same full name - there is no uniqueness
    /// constraint on it - but throws <see cref="PatientDocumentIdAlreadyRegisteredException"/> if
    /// the document id turns out to already be registered, including the case where a concurrent
    /// request won the race after the caller's own pre-check already passed.
    /// </summary>
    Task AddAsync(Patient patient, CancellationToken cancellationToken);

    /// <summary>
    /// Whether a patient whose document id normalizes (see <see cref="PatientDocumentIdNormalizer"/>)
    /// to <paramref name="normalizedDocumentId"/> already exists.
    /// </summary>
    Task<bool> ExistsByNormalizedDocumentIdAsync(string normalizedDocumentId, CancellationToken cancellationToken);

    /// <summary>
    /// Finds a patient by id, or null if none exists. Nothing in this feature's own scope calls
    /// this yet - it is the trivial, obviously-needed lookup turno booking will use later to
    /// validate that a patient id it was given actually exists.
    /// </summary>
    Task<Patient?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Returns every existing patient among <paramref name="ids"/>, each as its full
    /// <see cref="Patient"/>. Batches resolving several patients' names at once (e.g. a corridor's
    /// whole waiting-room queue) into one query instead of one per id.
    /// </summary>
    Task<IReadOnlyList<Patient>> FindByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of patients, most recently registered first.
    /// </summary>
    Task<IReadOnlyList<Patient>> ListAsync(int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of patients, backing the paginated list's total-count/total-pages.
    /// </summary>
    Task<int> CountAsync(CancellationToken cancellationToken);
}
