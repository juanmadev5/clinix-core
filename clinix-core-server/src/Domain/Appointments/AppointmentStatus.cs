namespace ClinixCore.Domain.Appointments;

/// <summary>
/// The closed set of states a turno/appointment can be in. Rescheduling only updates an
/// appointment's date/time on the same row - it never needs its own status, since "scheduled" is
/// the single active state a non-cancelled appointment is always in regardless of how many times
/// its date/time has changed.
/// Persisted and transmitted by name, never by ordinal.
/// </summary>
public enum AppointmentStatus
{
    Scheduled,
    Cancelled
}
