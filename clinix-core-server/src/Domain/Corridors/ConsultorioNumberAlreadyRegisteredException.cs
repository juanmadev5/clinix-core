namespace ClinixCore.Domain.Corridors;

/// <summary>
/// Thrown when a new consultorio's number already belongs to an existing consultorio anywhere in
/// the institution - <see cref="Consultorio.Number"/> is unique across every corridor, not just
/// within the one it's being registered into.
/// </summary>
public sealed class ConsultorioNumberAlreadyRegisteredException()
    : Exception("A consultorio with this number is already registered.");
