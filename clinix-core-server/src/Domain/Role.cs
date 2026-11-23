namespace ClinixCore.Domain;

/// <summary>
/// The closed set of roles a ClinixCore user account can have.
/// Persisted and transmitted by name, never by ordinal.
/// </summary>
public enum Role
{
    SysAdmin,
    Admin,
    Medic,
    Special,
    Reception,
    Display
}
