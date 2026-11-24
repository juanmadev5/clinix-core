namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when a requested start time is grid-valid (aligns with the médico's schedule and the
/// specialty's consultation duration) but is no longer available - either another active
/// appointment already occupies it, or two concurrent requests raced for the same slot and this
/// one lost at the database level. See <see cref="InvalidAppointmentSlotException"/> for a start
/// time that's off-grid in the first place, which is a different failure.
/// </summary>
public sealed class AppointmentSlotUnavailableException() : Exception("The requested appointment slot is no longer available.");
