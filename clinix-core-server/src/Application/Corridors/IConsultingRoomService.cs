using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.Corridors;

/// <summary>
/// Consulting room ("consultorio") creation and listing within a given corridor - `display`-only,
/// enforced at the controller level. See <see cref="ConsultingRoomService"/>.
/// </summary>
public interface IConsultingRoomService
{
    Task<ConsultingRoomResponse> CreateConsultingRoomAsync(
        Guid corridorId, CreateConsultingRoomRequest request, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);

    Task<PagedResponse<ConsultingRoomResponse>> ListConsultingRoomsAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken);
}
