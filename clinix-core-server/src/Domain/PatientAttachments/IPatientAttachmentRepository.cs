namespace ClinixCore.Domain.PatientAttachments;

/// <summary>
/// Persistence port for <see cref="PatientAttachment"/> metadata only - the file content itself
/// goes through <see cref="IAttachmentStorage"/>, never this repository.
/// </summary>
public interface IPatientAttachmentRepository
{
    /// <summary>
    /// Persists a new <see cref="PatientAttachment"/>. The caller already assigned its id and
    /// already uploaded the actual file content via <see cref="IAttachmentStorage"/> - see
    /// <see cref="PatientAttachment"/>.
    /// </summary>
    Task AddAsync(PatientAttachment attachment, CancellationToken cancellationToken);

    /// <summary>
    /// Finds an attachment by id, or null if none exists.
    /// </summary>
    Task<PatientAttachment?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of a patient's attachments, most recently created first.
    /// </summary>
    Task<IReadOnlyList<PatientAttachment>> ListByPatientAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of attachments for a patient, backing the paginated list's total-count/total-pages.
    /// </summary>
    Task<int> CountByPatientAsync(Guid patientId, CancellationToken cancellationToken);
}
