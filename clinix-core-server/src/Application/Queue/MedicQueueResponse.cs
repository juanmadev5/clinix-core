namespace ClinixCore.Application.Queue;

/// <summary>
/// One médico's own queue state - each entry of a <see cref="CorridorQueueResponse"/>, and also
/// what a médico reading their own queue gets back directly.
/// <see cref="ConsultingRoomNumber"/> is nullable because admin can clear a médico's consulting
/// room number after a display-managed corridor assignment already exists, leaving a stale
/// assignment with nothing to display - and a médico reading their own queue may never have been
/// assigned one at all.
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
