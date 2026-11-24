namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when a requested start time doesn't align with any slot the médico's schedule and the
/// specialty's consultation duration actually produce for the requested date - an arbitrary,
/// off-grid time, not a slot that's merely already taken (see
/// <see cref="AppointmentSlotUnavailableException"/> for that case).
/// </summary>
public sealed class InvalidAppointmentSlotException() : Exception("The requested time is not a valid appointment slot for this médico and specialty.");
