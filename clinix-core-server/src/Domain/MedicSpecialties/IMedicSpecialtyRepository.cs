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

    /// <summary>
    /// Returns one médico's enablement for one specialty, or null if that médico doesn't have it
    /// enabled - backs slot calculation and appointment booking/rescheduling, which both need this
    /// médico's own consultation duration for the specialty, if enabled at all.
    /// </summary>
    Task<MedicSpecialty?> FindByMedicAndSpecialtyAsync(Guid medicId, Guid specialtyId, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of medic ids that have <paramref name="specialtyId"/> enabled, excluding
    /// any médico whose account has since been deactivated - backs listing médicos available for
    /// a given specialty before booking.
    /// </summary>
    Task<IReadOnlyList<Guid>> ListMedicIdsBySpecialtyAsync(Guid specialtyId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of active médicos that have <paramref name="specialtyId"/> enabled, backing
    /// the paginated list's total-count/total-pages.
    /// </summary>
    Task<int> CountMedicsBySpecialtyAsync(Guid specialtyId, CancellationToken cancellationToken);
}
