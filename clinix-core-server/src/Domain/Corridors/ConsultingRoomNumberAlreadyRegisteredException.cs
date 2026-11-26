namespace ClinixCore.Domain.Corridors;

/// <summary>
/// Thrown when a new consulting room's number already belongs to an existing consulting room
/// anywhere in the institution - <see cref="ConsultingRoom.Number"/> is unique across every
/// corridor, not just within the one it's being registered into.
/// </summary>
public sealed class ConsultingRoomNumberAlreadyRegisteredException()
    : Exception("A consulting room with this number is already registered.");
