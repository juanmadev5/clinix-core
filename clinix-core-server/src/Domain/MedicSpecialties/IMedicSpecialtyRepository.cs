namespace ClinixCore.Domain.MedicSpecialties;

/// <summary>
/// Persistence port for the set of specialties a médico has enabled, each as a
/// <see cref="MedicSpecialty"/>.
/// </summary>
public interface IMedicSpecialtyRepository
{
    /// <summary>
    /// Replaces a médico's entire set of enabled specialties: deletes every one currently stored
    /// for <paramref name="medicId"/> and inserts <paramref name="specialties"/> instead,
    /// atomically - this backs a full-replace PUT, never an incremental update.
    /// </summary>
    Task ReplaceSpecialtiesAsync(Guid medicId, IReadOnlyList<MedicSpecialty> specialties, CancellationToken cancellationToken);

    /// <summary>
    /// Returns a médico's current set of enabled specialties.
    /// </summary>
    Task<IReadOnlyList<MedicSpecialty>> GetSpecialtiesAsync(Guid medicId, CancellationToken cancellationToken);
}
