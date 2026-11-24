namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when cancelling or rescheduling an appointment that's already cancelled.
/// </summary>
public sealed class AppointmentAlreadyCancelledException() : Exception("This appointment is already cancelled.");
