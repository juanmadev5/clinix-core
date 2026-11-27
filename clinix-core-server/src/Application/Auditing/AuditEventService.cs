using ClinixCore.Application.Pagination;
using ClinixCore.Domain.Auditing;

namespace ClinixCore.Application.Auditing;

/// <summary>
/// Read-only query path for the persisted audit trail backing the sys_admin observability panel
/// (also open to admin) - distinct from <see cref="IAuditLogger"/>, which every business service
/// calls to record an action.
/// </summary>
public sealed class AuditEventService(IAuditEventRepository auditEventRepository) : IAuditEventService
{
    public async Task<PagedResponse<AuditEventResponse>> ListAuditEventsAsync(
        string? actionPrefix,
        Guid? actorId,
        DateTimeOffset? from,
        DateTimeOffset? to,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var filter = new AuditEventListFilter(actionPrefix, actorId, from, to);

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var auditEvents = await auditEventRepository.ListAsync(filter, safePage, safePageSize, cancellationToken);
        var totalCount = await auditEventRepository.CountAsync(filter, cancellationToken);

        var items = auditEvents.Select(ToResponse).ToList();

        return new PagedResponse<AuditEventResponse>(items, safePage, safePageSize, totalCount);
    }

    private static AuditEventResponse ToResponse(StoredAuditEvent auditEvent) =>
        new(auditEvent.Id, auditEvent.Action, auditEvent.ActorId, auditEvent.ActorRole, auditEvent.TargetId, auditEvent.TargetType, auditEvent.OccurredAt);
}
