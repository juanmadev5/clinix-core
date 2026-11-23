namespace ClinixCore.Domain.Medics;

/// <summary>
/// Thrown when a médico-scoped path parameter doesn't resolve to an existing user with role
/// Medic - either the id doesn't exist at all, or it belongs to a user with a different role.
/// Checked only after the acting user's own coarse permission has already passed, so a request
/// about a nonexistent médico is reported as 404, never as 403 - see IMedicAccessGuard in this
/// same namespace.
/// </summary>
public sealed class MedicNotFoundException() : Exception("The requested médico account does not exist.");
