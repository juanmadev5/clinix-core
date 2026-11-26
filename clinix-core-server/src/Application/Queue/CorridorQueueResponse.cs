namespace ClinixCore.Application.Queue;

/// <summary>
/// A corridor's current waiting-room state - every médico assigned to it, each with their own
/// consulting room number, who they're currently attending (if anyone), and their remaining
/// waiting queue in strict turno order. Read-only; the real-time push (see
/// ClinixCore.Domain.Queue.IQueueNotifier) is what keeps a connected client in sync afterward -
/// this is only the initial/catch-up snapshot.
/// </summary>
public sealed record CorridorQueueResponse(Guid CorridorId, IReadOnlyList<MedicQueueResponse> Medics);

/// <summary>
/// One médico's own slice of a <see cref="CorridorQueueResponse"/>.
/// <see cref="ConsultingRoomNumber"/> is nullable because admin can clear a médico's consulting
/// room number after a display-managed corridor assignment already exists, leaving a stale
/// assignment with nothing to display.
/// </summary>
public sealed record MedicQueueResponse(
    Guid MedicId,
    string MedicFirstName,
    string MedicLastName,
    int? ConsultingRoomNumber,
    CurrentPatientResponse? CurrentPatient,
    IReadOnlyList<WaitingPatientResponse> WaitingQueue);

/// <summary>
/// The patient a médico is currently attending (their in-progress appointment), if any.
/// </summary>
public sealed record CurrentPatientResponse(Guid AppointmentId, Guid PatientId, string PatientFullName);

/// <summary>
/// One patient still waiting in a médico's queue, in strict turno order.
/// </summary>
public sealed record WaitingPatientResponse(Guid AppointmentId, Guid PatientId, string PatientFullName, TimeOnly StartTime);
