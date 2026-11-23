namespace ClinixCore.Domain.Specialties;

/// <summary>
/// Thrown when a new specialty's name already belongs to an existing specialty, compared
/// case-insensitively. Checked only after the acting user's permission to create a specialty has
/// already been confirmed - see SpecialtyService in Application/Specialties.
/// </summary>
public sealed class SpecialtyNameAlreadyRegisteredException() : Exception("A specialty with this name is already registered.");
