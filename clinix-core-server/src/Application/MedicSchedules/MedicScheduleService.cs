using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.MedicSchedules;
using ClinixCore.Domain.Medics;

namespace ClinixCore.Application.MedicSchedules;

public sealed class MedicScheduleService(
    IMedicScheduleRepository medicScheduleRepository,
    IMedicAccessGuard medicAccessGuard,
    IAuditLogger auditLogger) : IMedicScheduleService
{
    public async Task<IReadOnlyList<MedicScheduleBlockResponse>> ReplaceScheduleAsync(
        Guid medicId,
        ReplaceMedicScheduleRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await medicAccessGuard.EnsureCanConfigureAsync(medicId, actingUserId, actingUserRole, cancellationToken);

        EnsureNoOverlaps(request.Blocks);

        var blocks = request.Blocks
            .Select(block => new MedicScheduleBlock(Guid.NewGuid(), medicId, block.DayOfWeek, block.StartTime, block.EndTime))
            .ToList();

        await medicScheduleRepository.ReplaceScheduleAsync(medicId, blocks, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.MedicScheduleReplaced, actingUserId, actingUserRole, medicId, AuditTargetTypes.Medic));

        return blocks.Select(ToResponse).ToList();
    }

    public async Task<PagedResponse<MedicScheduleBlockResponse>> GetScheduleAsync(
        Guid medicId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        await medicAccessGuard.EnsureCanViewAsync(medicId, actingUserId, actingUserRole, cancellationToken);

        var blocks = await medicScheduleRepository.GetScheduleAsync(medicId, cancellationToken);

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var pagedBlocks = blocks
            .Skip((safePage - 1) * safePageSize)
            .Take(safePageSize)
            .Select(ToResponse)
            .ToList();

        return new PagedResponse<MedicScheduleBlockResponse>(pagedBlocks, safePage, safePageSize, blocks.Count);
    }

    private static MedicScheduleBlockResponse ToResponse(MedicScheduleBlock block) =>
        new(block.Id, block.DayOfWeek, block.StartTime, block.EndTime);

    /// <summary>
    /// Groups the requested blocks by day and, within each day, sorts them by start time: if any
    /// block starts before the previous one (in that sorted order) ends, the two overlap. Two
    /// blocks that are merely back-to-back (one starts exactly when the other ends) are not
    /// treated as overlapping.
    /// </summary>
    private static void EnsureNoOverlaps(IReadOnlyList<ScheduleBlockRequest> blocks)
    {
        var blocksGroupedByDay = blocks.GroupBy(block => block.DayOfWeek);
        foreach (var dayBlocks in blocksGroupedByDay)
        {
            var blocksOrderedByStartTime = dayBlocks.OrderBy(block => block.StartTime).ToList();
            for (var index = 1; index < blocksOrderedByStartTime.Count; index++)
            {
                if (blocksOrderedByStartTime[index].StartTime < blocksOrderedByStartTime[index - 1].EndTime)
                {
                    throw new ScheduleBlockOverlapException();
                }
            }
        }
    }
}
