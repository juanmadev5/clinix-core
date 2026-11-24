namespace ClinixCore.Domain.ConsultationNotes;

/// <summary>
/// Persistence port for <see cref="ConsultationNote"/>. Append-only, matching the entity itself -
/// there is deliberately no update/delete method here; a correction is a new note, not an edit of
/// an existing one. No single-note lookup is exposed either, since nothing in this feature's own
/// scope needs one yet - add it if a future caller actually does, rather than ahead of need.
/// </summary>
public interface IConsultationNoteRepository
{
    /// <summary>
    /// Persists a new <see cref="ConsultationNote"/>. The caller already assigned its id - see
    /// <see cref="ConsultationNote"/>.
    /// </summary>
    Task AddAsync(ConsultationNote note, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of a patient's consultation notes, most recently created first.
    /// </summary>
    Task<IReadOnlyList<ConsultationNote>> ListByPatientAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of consultation notes for a patient, backing the paginated list's
    /// total-count/total-pages.
    /// </summary>
    Task<int> CountByPatientAsync(Guid patientId, CancellationToken cancellationToken);
}
