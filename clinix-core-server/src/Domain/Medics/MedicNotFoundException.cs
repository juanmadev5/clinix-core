namespace ClinixCore.Domain.Medics;

/// <summary>
/// Thrown when a médico-scoped reference doesn't resolve to a usable médico account: the id
/// doesn't exist at all, belongs to a user with a different role, or belongs to a médico account
/// that's since been deactivated. For a médico-scoped path parameter, checked only after the
/// acting user's own coarse permission has already passed, so a request about a nonexistent
/// médico is reported as 404, never as 403 - see IMedicAccessGuard in this same namespace, and
/// AppointmentService's own médico-bookability check for appointment creation/available slots.
/// </summary>
public sealed class MedicNotFoundException() : Exception("The requested médico account does not exist.");
