namespace ClinixCore.Application.Corridors;

/// <summary>
/// Shared shape for a consulting room returned to a caller - used both for the consulting room
/// just created and for each item of the paginated list.
/// </summary>
public sealed record ConsultingRoomResponse(Guid ConsultingRoomId, Guid CorridorId, int Number);
