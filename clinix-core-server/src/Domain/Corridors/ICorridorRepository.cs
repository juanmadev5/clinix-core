namespace ClinixCore.Domain.Corridors;

/// <summary>
/// Persistence port for <see cref="Corridor"/>.
/// </summary>
public interface ICorridorRepository
{
    Task AddAsync(Corridor corridor, CancellationToken cancellationToken);

    /// <summary>
    /// Finds a corridor by id, or null if none exists. Backs resolving a corridor-scoped path
    /// parameter (consulting-room creation/listing, médico-corridor assignment) to an actual
    /// record.
    /// </summary>
    Task<Corridor?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of corridors, ordered by name.
    /// </summary>
    Task<IReadOnlyList<Corridor>> ListAsync(int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of corridors, backing the paginated list's total-count/total-pages.
    /// </summary>
    Task<int> CountAsync(CancellationToken cancellationToken);
}
