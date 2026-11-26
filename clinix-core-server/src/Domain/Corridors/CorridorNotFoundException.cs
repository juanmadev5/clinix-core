namespace ClinixCore.Domain.Corridors;

/// <summary>
/// Thrown when a corridor-scoped path parameter doesn't resolve to an existing
/// <see cref="Corridor"/> - checked before validating a consulting-room-creation or
/// médico-corridor-assignment request body, so a request against a nonexistent corridor is
/// reported as 404 regardless of what the body contains.
/// </summary>
public sealed class CorridorNotFoundException() : Exception("The requested corridor does not exist.");
