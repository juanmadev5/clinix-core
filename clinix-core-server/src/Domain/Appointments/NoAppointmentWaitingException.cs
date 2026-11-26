namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when a médico tries to call the next patient but has no remaining <see
/// cref="AppointmentStatus.Scheduled"/> appointment for today - there is nobody left to call in.
/// </summary>
public sealed class NoAppointmentWaitingException() : Exception("There is no waiting appointment left to call for today.");
