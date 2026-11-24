namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when the acting user's role isn't allowed to create, cancel, or reschedule an
/// appointment under the current institution mode - see <see cref="AppointmentAccessGuard"/>.
/// </summary>
public sealed class AppointmentActionNotAllowedException() : Exception("The acting user is not allowed to perform this action on an appointment.");
