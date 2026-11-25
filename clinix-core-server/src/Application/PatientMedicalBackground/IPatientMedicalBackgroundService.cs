using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.PatientMedicalBackground;

/// <summary>
/// Alergias y antecedentes relevantes: a patient's persistent, not-consultation-bound list of
/// medical-background facts. Every action - create, list, deactivate - goes through the same
/// <see cref="ClinixCore.Domain.PatientAccess.IPatientAccessGuard"/> check as consultation notes/
/// prescriptions - the access rule doesn't distinguish read from write, so neither does this
/// service.
/// </summary>
public interface IPatientMedicalBackgroundService
{
    /// <summary>
    /// Records a new medical-background entry for <paramref name="patientId"/>.
    /// </summary>
    Task<PatientMedicalBackgroundEntryResponse> CreateEntryAsync(
        Guid patientId,
        CreatePatientMedicalBackgroundEntryRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of <paramref name="patientId"/>'s entries, most recently created first.
    /// Only active entries unless <paramref name="includeInactive"/> is true.
    /// </summary>
    Task<PagedResponse<PatientMedicalBackgroundEntryResponse>> ListEntriesAsync(
        Guid patientId,
        Guid actingUserId,
        Role actingUserRole,
        bool includeInactive,
        int page,
        int pageSize,
        CancellationToken cancellationToken);

    /// <summary>
    /// Marks an existing, not-yet-inactive entry inactive.
    /// </summary>
    Task<PatientMedicalBackgroundEntryResponse> DeactivateEntryAsync(
        Guid patientId,
        Guid entryId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);
}
