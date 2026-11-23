namespace ClinixCore.Domain.Medics;

/// <summary>
/// Thrown when the acting user isn't allowed to view or configure a given médico's schedule or
/// enabled specialties: admin may always view any médico and may also configure any médico while
/// an admin account exists anywhere (clinic mode); otherwise only the médico themselves, and only
/// their own - see IMedicAccessGuard in this same namespace.
/// </summary>
public sealed class MedicConfigurationNotAllowedException() : Exception("The acting user is not allowed to view or configure this médico's account.");
