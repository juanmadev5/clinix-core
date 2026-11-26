namespace ClinixCore.Domain.Corridors;

/// <summary>
/// Persistence port for <see cref="ConsultingRoom"/>.
/// </summary>
public interface IConsultingRoomRepository
{
    /// <summary>
    /// Persists a new <see cref="ConsultingRoom"/>. Throws
    /// <see cref="ConsultingRoomNumberAlreadyRegisteredException"/> if
    /// <see cref="ConsultingRoom.Number"/> turns out to already be registered anywhere in the
    /// institution, including the case where a concurrent request won the race after the caller's
    /// own pre-check already passed.
    /// </summary>
    Task AddAsync(ConsultingRoom consultingRoom, CancellationToken cancellationToken);

    /// <summary>
    /// Whether a consulting room with this number already exists anywhere in the institution.
    /// </summary>
    Task<bool> ExistsByNumberAsync(int number, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of a given corridor's consulting rooms, ordered by number.
    /// </summary>
    Task<IReadOnlyList<ConsultingRoom>> ListByCorridorAsync(Guid corridorId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of consulting rooms within a given corridor, backing the paginated list's
    /// total-count/total-pages.
    /// </summary>
    Task<int> CountByCorridorAsync(Guid corridorId, CancellationToken cancellationToken);
}
