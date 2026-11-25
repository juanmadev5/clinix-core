using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.Prescriptions;

/// <summary>
/// Recetas/prescripciones médicas. Both reading and writing go through the same
/// <see cref="ClinixCore.Domain.PatientAccess.IPatientAccessGuard"/> check - the access rule
/// doesn't distinguish read from write, so neither does this service.
/// </summary>
public interface IPrescriptionService
{
    /// <summary>
    /// Records a new prescription for <paramref name="patientId"/>.
    /// </summary>
    Task<PrescriptionResponse> CreatePrescriptionAsync(
        Guid patientId,
        CreatePrescriptionRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of <paramref name="patientId"/>'s prescriptions, most recently created
    /// first.
    /// </summary>
    Task<PagedResponse<PrescriptionResponse>> ListPrescriptionsAsync(
        Guid patientId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
