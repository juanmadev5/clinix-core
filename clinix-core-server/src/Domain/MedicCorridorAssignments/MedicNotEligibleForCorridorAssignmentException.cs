namespace ClinixCore.Domain.MedicCorridorAssignments;

/// <summary>
/// Thrown when a médico-corridor-assignment request's médico doesn't have a consulting room
/// number assigned by admin yet (<see cref="Users.User.ConsultingRoomNumber"/> is null) - a
/// médico without an assigned consulting room is not eligible for a pasillo assignment. Checked only after
/// confirming the médico id actually resolves to an existing médico account - see
/// <see cref="IMedicCorridorAssignmentRepository"/>.
/// </summary>
public sealed class MedicNotEligibleForCorridorAssignmentException()
    : Exception("The médico must have a consulting room number assigned before being eligible for a corridor assignment.");
