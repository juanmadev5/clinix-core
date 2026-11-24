namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when an appointment id doesn't resolve to an existing appointment.
/// </summary>
public sealed class AppointmentNotFoundException() : Exception("The requested appointment does not exist.");
