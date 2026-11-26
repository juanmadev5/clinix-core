namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when a médico tries to call the next patient while already having an <see
/// cref="AppointmentStatus.InProgress"/> appointment - a médico attends exactly one patient at a
/// time and must complete it (see Appointment.CompleteConsultation) before calling another.
/// </summary>
public sealed class MedicAlreadyAttendingException() : Exception("This médico already has an in-progress appointment and must complete it before calling the next one.");
