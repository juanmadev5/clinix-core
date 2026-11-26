namespace ClinixCore.Application.Corridors;

/// <summary>
/// Shared shape for a consultorio returned to a caller - used both for the consultorio just
/// created and for each item of the paginated list.
/// </summary>
public sealed record ConsultorioResponse(Guid ConsultorioId, Guid CorridorId, int Number);
