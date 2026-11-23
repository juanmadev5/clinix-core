using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.MedicSchedules;

/// <summary>
/// Replaces and fetches a médico's weekly schedule. Who may act on whose schedule is enforced by
/// <see cref="ClinixCore.Domain.Medics.IMedicAccessGuard"/>, shared with médico-specialty
/// enablement since both follow the exact same permission rule.
/// </summary>
public interface IMedicScheduleService
{
    Task<IReadOnlyList<MedicScheduleBlockResponse>> ReplaceScheduleAsync(
        Guid medicId,
        ReplaceMedicScheduleRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    Task<PagedResponse<MedicScheduleBlockResponse>> GetScheduleAsync(
        Guid medicId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
