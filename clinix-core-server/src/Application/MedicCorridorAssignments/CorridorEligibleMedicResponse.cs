namespace ClinixCore.Application.MedicCorridorAssignments;

/// <summary>
/// One médico `display` may assign to a corridor. <see cref="ConsultingRoomNumber"/> is never
/// null here - having one is exactly what makes a médico eligible. <see cref="CorridorId"/> is the
/// médico's current corridor assignment, or null if they aren't assigned to one yet.
/// </summary>
public sealed record CorridorEligibleMedicResponse(
    Guid MedicId, string FirstName, string LastName, int ConsultingRoomNumber, Guid? CorridorId);
