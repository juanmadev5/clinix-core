namespace ClinixCore.Domain.Queue;

/// <summary>
/// Everything a corridor's waiting-room screen needs for its own text-to-speech announcement when
/// a patient is called in or a consultation finishes - the patient's and médico's names and the
/// consulting room number. Deliberately carries nothing else: this is a real-time broadcast
/// payload, not an audit record, so unlike Domain.Auditing.AuditEvent it may (and must) include
/// names.
/// </summary>
public sealed record QueueNotification(
    QueueEventType EventType,
    Guid AppointmentId,
    Guid MedicId,
    string MedicFullName,
    Guid PatientId,
    string PatientFullName,
    int ConsultingRoomNumber);
