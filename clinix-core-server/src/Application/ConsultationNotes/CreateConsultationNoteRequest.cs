namespace ClinixCore.Application.ConsultationNotes;

public sealed record CreateConsultationNoteRequest(string Content, Guid? AppointmentId);
