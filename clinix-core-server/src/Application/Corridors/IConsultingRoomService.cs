using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.Corridors;

/// <summary>
/// Consultorio ("room") creation and listing within a given corridor - `display`-only, enforced
/// at the controller level. See <see cref="ConsultorioService"/>.
/// </summary>
public interface IConsultorioService
{
    Task<ConsultorioResponse> CreateConsultorioAsync(
        Guid corridorId, CreateConsultorioRequest request, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);

    Task<PagedResponse<ConsultorioResponse>> ListConsultoriosAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken);
}
