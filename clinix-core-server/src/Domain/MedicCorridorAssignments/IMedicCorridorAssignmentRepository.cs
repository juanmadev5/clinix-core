namespace ClinixCore.Domain.MedicCorridorAssignments;

/// <summary>
/// Persistence port for <see cref="MedicCorridorAssignment"/>.
/// </summary>
public interface IMedicCorridorAssignmentRepository
{
    /// <summary>
    /// Assigns a médico to a corridor: deletes that médico's current assignment, if any, and
    /// inserts <paramref name="assignment"/> instead, atomically - a médico works out of exactly
    /// one corridor at a time, and re-assigning silently replaces the prior one rather than
    /// requiring a separate unassign step first.
    /// </summary>
    Task AssignAsync(MedicCorridorAssignment assignment, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of a given corridor's current médico assignments, ordered by assignment
    /// time, most recent first.
    /// </summary>
    Task<IReadOnlyList<MedicCorridorAssignment>> ListByCorridorAsync(Guid corridorId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of médicos currently assigned to a given corridor, backing the paginated
    /// list's total-count/total-pages.
    /// </summary>
    Task<int> CountByCorridorAsync(Guid corridorId, CancellationToken cancellationToken);
}
