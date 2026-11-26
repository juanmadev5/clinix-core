namespace ClinixCore.Domain.Corridors;

/// <summary>
/// A physical consulting room ("consultorio") belonging to a <see cref="Corridor"/>, registered
/// by `display`. <see cref="Number"/> is unique across the whole institution, not just within its
/// own corridor - two corridors can never contain a room with the same physical number. Unrelated
/// to a médico's own <see cref="Users.User.ConsultingRoomNumber"/>, which admin assigns
/// independently of this catalog.
/// </summary>
public sealed class ConsultingRoom
{
    public ConsultingRoom(Guid id, Guid corridorId, int number, Guid createdBy, DateTimeOffset createdAt)
    {
        Id = id;
        CorridorId = corridorId;
        Number = number;
        CreatedBy = createdBy;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public Guid CorridorId { get; }

    public int Number { get; }

    public Guid CreatedBy { get; }

    public DateTimeOffset CreatedAt { get; }
}
