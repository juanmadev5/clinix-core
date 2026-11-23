namespace ClinixCore.Domain.MedicSchedules;

/// <summary>
/// Thrown when two schedule blocks requested for the same médico overlap on the same day -
/// checked after every block's own start-before-end shape has already passed field-level
/// validation, since detecting an overlap needs to compare blocks against each other, not just
/// each one's own fields.
/// </summary>
public sealed class ScheduleBlockOverlapException() : Exception("Two or more requested schedule blocks for the same day overlap.");
