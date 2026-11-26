namespace ClinixCore.Domain.Appointments;

/// <summary>
/// The closed set of states a turno/appointment can be in. Rescheduling only updates an
/// appointment's date/time on the same row - it never needs its own status, since "scheduled" is
/// the state a non-cancelled, not-yet-attended appointment is always in regardless of how many
/// times its date/time has changed. The waiting-room queue flow moves a <see cref="Scheduled"/>
/// appointment to <see cref="InProgress"/> once the médico calls the patient in, and from there to
/// <see cref="Completed"/> once the médico finishes - see Appointment.StartConsultation/
/// CompleteConsultation. A médico can have at most one <see cref="InProgress"/> appointment at a
/// time, enforced by AppointmentService/AppointmentRepository.
/// Persisted and transmitted by name, never by ordinal.
/// </summary>
public enum AppointmentStatus
{
    Scheduled,
    Cancelled,
    InProgress,
    Completed
}
