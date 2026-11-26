namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when completing an appointment that isn't currently <see
/// cref="AppointmentStatus.InProgress"/> - either it was never called in, or it was already
/// completed.
/// </summary>
public sealed class AppointmentNotInProgressException() : Exception("This appointment is not currently in progress.");
