namespace ClinixCore.Domain.Specialties;

/// <summary>
/// Persistence port for <see cref="Specialty"/>.
/// </summary>
public interface ISpecialtyRepository
{
    /// <summary>
    /// Persists a new <see cref="Specialty"/>. The caller already assigned its id - see
    /// <see cref="Specialty"/>. Throws <see cref="SpecialtyNameAlreadyRegisteredException"/> if the
    /// name turns out to already be registered, including the case where a concurrent request won
    /// the race after the caller's own pre-check already passed.
    /// </summary>
    Task AddAsync(Specialty specialty, CancellationToken cancellationToken);

    /// <summary>
    /// Whether a specialty whose name normalizes (see <see cref="SpecialtyNameNormalizer"/>) to
    /// <paramref name="normalizedName"/> already exists.
    /// </summary>
    Task<bool> ExistsByNormalizedNameAsync(string normalizedName, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of specialties, ordered by name.
    /// </summary>
    Task<IReadOnlyList<Specialty>> ListAsync(int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Returns the subset of <paramref name="ids"/> that actually exist, each as its full
    /// <see cref="Specialty"/>. Used both to validate that every specialty id a médico is being
    /// enabled for actually exists, and to resolve each enabled specialty's name for display.
    /// </summary>
    Task<IReadOnlyList<Specialty>> FindByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of specialties, backing the paginated list's total-count/total-pages.
    /// </summary>
    Task<int> CountAsync(CancellationToken cancellationToken);
}
