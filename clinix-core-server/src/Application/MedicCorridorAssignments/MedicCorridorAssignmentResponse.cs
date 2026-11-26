namespace ClinixCore.Application.MedicCorridorAssignments;

/// <summary>
/// Shared shape for a médico-corridor assignment returned to a caller - used both for the
/// assignment just created and for each item of the paginated list. Includes the médico's name so
/// a `display` caller never needs a second lookup just to show who's assigned.
/// </summary>
public sealed record MedicCorridorAssignmentResponse(
    Guid AssignmentId, Guid CorridorId, Guid MedicId, string MedicFirstName, string MedicLastName, DateTimeOffset AssignedAt);
