namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Thrown when a médico attempts to read, call, or complete a queue/appointment that isn't their
/// own - reading a different médico's queue, calling the next patient for a different médico's
/// queue, or completing a different médico's consultation. Unlike
/// <see cref="AppointmentActionNotAllowedException"/> (institution-mode-derived role check for
/// create/cancel/reschedule), this is a plain self-only ownership check that applies regardless of
/// institution mode.
/// </summary>
public sealed class QueueActionNotAllowedException() : Exception("A médico may only view or act on their own queue and appointments.");
