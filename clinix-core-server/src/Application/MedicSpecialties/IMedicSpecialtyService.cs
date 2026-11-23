using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.MedicSpecialties;

/// <summary>
/// Replaces and fetches the set of specialties a médico has enabled. Who may act on whose
/// enablement is enforced by <see cref="ClinixCore.Domain.Medics.IMedicAccessGuard"/>, shared
/// with médico schedule configuration since both follow the exact same permission rule.
/// </summary>
public interface IMedicSpecialtyService
{
    Task<IReadOnlyList<MedicSpecialtyResponse>> ReplaceSpecialtiesAsync(
        Guid medicId,
        ReplaceMedicSpecialtiesRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    Task<PagedResponse<MedicSpecialtyResponse>> GetSpecialtiesAsync(
        Guid medicId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
