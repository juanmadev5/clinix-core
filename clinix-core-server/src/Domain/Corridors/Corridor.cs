namespace ClinixCore.Domain.Corridors;

/// <summary>
/// A physical corridor ("pasillo") of the institution's waiting-room signage, registered by
/// `display`. Holds no real-time queue state itself - just the catalog entry a
/// <see cref="ConsultingRoom"/> and, separately, a médico assignment reference by id.
/// </summary>
public sealed class Corridor
{
    public Corridor(Guid id, string name, Guid createdBy, DateTimeOffset createdAt)
    {
        Id = id;
        Name = name;
        CreatedBy = createdBy;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public string Name { get; }

    public Guid CreatedBy { get; }

    public DateTimeOffset CreatedAt { get; }
}
