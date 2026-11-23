namespace ClinixCore.Domain.MedicSchedules;

/// <summary>
/// Persistence port for a médico's weekly schedule, as a set of <see cref="MedicScheduleBlock"/>.
/// </summary>
public interface IMedicScheduleRepository
{
    /// <summary>
    /// Replaces a médico's entire schedule: deletes every block currently stored for
    /// <paramref name="medicId"/> and inserts <paramref name="blocks"/> instead, atomically - this
    /// backs a full-replace PUT, never an incremental update.
    /// </summary>
    Task ReplaceScheduleAsync(Guid medicId, IReadOnlyList<MedicScheduleBlock> blocks, CancellationToken cancellationToken);

    /// <summary>
    /// Returns a médico's current schedule.
    /// </summary>
    Task<IReadOnlyList<MedicScheduleBlock>> GetScheduleAsync(Guid medicId, CancellationToken cancellationToken);
}
