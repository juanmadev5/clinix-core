namespace ClinixCore.Domain.Specialties;

/// <summary>
/// Normalizes a specialty name to this project's canonical, case-insensitive comparison form.
/// Mirrors ClinixCore.Domain.Users.EmailNormalizer: every write (creation) and read (duplicate
/// check) goes through this before comparing, so two specialties can never differ only by casing -
/// e.g. "Cardiología" and "cardiología" collide. Unlike email, a specialty's own Name keeps the
/// casing it was entered with, since it's shown to users elsewhere in the system; only the
/// comparison form produced here is normalized.
/// </summary>
public static class SpecialtyNameNormalizer
{
    public static string Normalize(string name) => name.Trim().ToLowerInvariant();
}
