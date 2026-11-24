namespace ClinixCore.Domain.ConsultationNotes;

/// <summary>
/// Thrown when a consultation note's optional AppointmentId doesn't resolve to an existing
/// appointment, or resolves to one that belongs to a different patient than the note itself.
/// </summary>
public sealed class InvalidConsultationNoteAppointmentException()
    : Exception("The referenced appointment does not exist or does not belong to this patient.");
