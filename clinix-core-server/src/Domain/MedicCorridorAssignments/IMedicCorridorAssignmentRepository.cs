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

    /// <summary>
    /// Finds the médico's current corridor assignment, or null if they aren't assigned to one -
    /// used to resolve which corridor's screen(s) to notify when that médico calls a patient in or
    /// completes a consultation.
    /// </summary>
    Task<MedicCorridorAssignment?> FindByMedicAsync(Guid medicId, CancellationToken cancellationToken);

    /// <summary>
    /// Returns the current corridor assignment of every médico among <paramref name="medicIds"/>
    /// that has one - médicos without an assignment are simply absent from the result. Batches
    /// resolving a whole page of médicos' current corridors into one query instead of one per id.
    /// </summary>
    Task<IReadOnlyList<MedicCorridorAssignment>> FindByMedicsAsync(IReadOnlyList<Guid> medicIds, CancellationToken cancellationToken);

    /// <summary>
    /// Returns every médico currently assigned to a given corridor, unpaginated - unlike
    /// <see cref="ListByCorridorAsync"/>'s own paginated REST listing, the live waiting-room queue
    /// view always needs the complete, real set a physical corridor's handful of consulting rooms
    /// is naturally bounded to, never a partial page of it.
    /// </summary>
    Task<IReadOnlyList<MedicCorridorAssignment>> ListAllByCorridorAsync(Guid corridorId, CancellationToken cancellationToken);
}
