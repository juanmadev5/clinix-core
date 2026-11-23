using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.Specialties;

/// <summary>
/// Specialty creation and listing. Creation is allowed only for whichever single role may define
/// specialties under the current institution mode: admin when any admin account exists (clinic
/// case), or the lone médico when none does (independent case, derived from that existence check
/// alone - never a separate settings table). See <see cref="SpecialtyService"/> for the
/// implementation.
/// </summary>
public interface ISpecialtyService
{
    Task<SpecialtyResponse> CreateSpecialtyAsync(
        CreateSpecialtyRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    Task<PagedResponse<SpecialtyResponse>> ListSpecialtiesAsync(int page, int pageSize, CancellationToken cancellationToken);
}
