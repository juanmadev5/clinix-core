namespace ClinixCore.Domain.ConsultationNotes;

/// <summary>
/// A free-text diagnosis/consultation note recorded against a patient's historia clínica over
/// time, across different consultations. Append-only by design - there is
/// deliberately no way to edit or delete one once created; a correction is a new note, not an
/// edit of history, mirroring how a real clinical record stays immutable for legal/audit
/// integrity. <see cref="AppointmentId"/> optionally ties the note to the turno it was written
/// during, but is never required - a retroactive note, or one written outside the formal slot
/// system entirely, is equally valid.
/// </summary>
public sealed class ConsultationNote
{
    public ConsultationNote(
        Guid id,
        Guid patientId,
        Guid? appointmentId,
        Guid authorId,
        string content,
        DateTimeOffset createdAt)
    {
        Id = id;
        PatientId = patientId;
        AppointmentId = appointmentId;
        AuthorId = authorId;
        Content = content;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public Guid PatientId { get; }

    public Guid? AppointmentId { get; }

    public Guid AuthorId { get; }

    public string Content { get; }

    public DateTimeOffset CreatedAt { get; }
}
