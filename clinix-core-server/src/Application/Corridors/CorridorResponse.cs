namespace ClinixCore.Application.Corridors;

/// <summary>
/// Shared shape for a corridor returned to a caller - used both for the corridor just created and
/// for each item of the paginated list.
/// </summary>
public sealed record CorridorResponse(Guid CorridorId, string Name);
