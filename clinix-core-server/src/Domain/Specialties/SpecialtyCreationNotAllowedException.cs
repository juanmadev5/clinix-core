namespace ClinixCore.Domain.Specialties;

/// <summary>
/// Thrown when the acting user's role isn't allowed to create a specialty under the current
/// institution mode (admin in the clinic case, the lone médico in the independent case, derived
/// from whether any admin account exists - never a separate settings table). Checked before any
/// duplicate-name check, so a rejection never reveals whether the requested name is already
/// registered - see SpecialtyService in Application/Specialties.
/// </summary>
public sealed class SpecialtyCreationNotAllowedException() : Exception("The acting user is not allowed to create a specialty.");
