namespace ClinixCore.Domain.Corridors;

/// <summary>
/// Persistence port for <see cref="Consultorio"/>.
/// </summary>
public interface IConsultorioRepository
{
    /// <summary>
    /// Persists a new <see cref="Consultorio"/>. Throws
    /// <see cref="ConsultorioNumberAlreadyRegisteredException"/> if <see cref="Consultorio.Number"/>
    /// turns out to already be registered anywhere in the institution, including the case where a
    /// concurrent request won the race after the caller's own pre-check already passed.
    /// </summary>
    Task AddAsync(Consultorio consultorio, CancellationToken cancellationToken);

    /// <summary>
    /// Whether a consultorio with this number already exists anywhere in the institution.
    /// </summary>
    Task<bool> ExistsByNumberAsync(int number, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of a given corridor's consultorios, ordered by number.
    /// </summary>
    Task<IReadOnlyList<Consultorio>> ListByCorridorAsync(Guid corridorId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of consultorios within a given corridor, backing the paginated list's
    /// total-count/total-pages.
    /// </summary>
    Task<int> CountByCorridorAsync(Guid corridorId, CancellationToken cancellationToken);
}
