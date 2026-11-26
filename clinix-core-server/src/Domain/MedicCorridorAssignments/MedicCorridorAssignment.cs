namespace ClinixCore.Domain.MedicCorridorAssignments;

/// <summary>
/// A médico's current corridor ("pasillo") assignment, made only by `display`. A médico works out
/// of exactly one corridor at a time - assigning a médico who already has an assignment silently
/// replaces it, there is no separate unassign step; see
/// <see cref="IMedicCorridorAssignmentRepository"/>.
/// </summary>
public sealed class MedicCorridorAssignment
{
    public MedicCorridorAssignment(Guid id, Guid medicId, Guid corridorId, Guid assignedBy, DateTimeOffset assignedAt)
    {
        Id = id;
        MedicId = medicId;
        CorridorId = corridorId;
        AssignedBy = assignedBy;
        AssignedAt = assignedAt;
    }

    public Guid Id { get; }

    public Guid MedicId { get; }

    public Guid CorridorId { get; }

    public Guid AssignedBy { get; }

    public DateTimeOffset AssignedAt { get; }
}
