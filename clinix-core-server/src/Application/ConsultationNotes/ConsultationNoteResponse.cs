namespace ClinixCore.Application.ConsultationNotes;

/// <summary>
/// Shared shape for a consultation note returned to a caller - used both for the note just
/// created and for each item of the paginated list.
/// </summary>
public sealed record ConsultationNoteResponse(
    Guid ConsultationNoteId,
    Guid PatientId,
    Guid? AppointmentId,
    Guid AuthorId,
    string Content,
    DateTimeOffset CreatedAt);
