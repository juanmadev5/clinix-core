using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.Corridors;

/// <summary>
/// Corridor ("pasillo") creation and listing - `display`-only, enforced at the controller level
/// since this rule doesn't branch on institution mode. See <see cref="CorridorService"/>.
/// </summary>
public interface ICorridorService
{
    Task<CorridorResponse> CreateCorridorAsync(CreateCorridorRequest request, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);

    Task<PagedResponse<CorridorResponse>> ListCorridorsAsync(int page, int pageSize, CancellationToken cancellationToken);
}
