using ClinixCore.Application.Pagination;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Auditing;

/// <summary>
/// Read-only query path for the persisted audit trail backing the sys_admin observability panel
/// (also open to admin) - distinct from <see cref="IAuditLogger"/>, which every business service
/// calls to record an action.
/// </summary>
public sealed class AuditEventService(IAuditEventRepository auditEventRepository, IUserRepository userRepository) : IAuditEventService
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

        var actorEmailsById = await ResolveActorEmailsAsync(auditEvents, cancellationToken);

        var items = auditEvents.Select(auditEvent => ToResponse(auditEvent, actorEmailsById)).ToList();

        return new PagedResponse<AuditEventResponse>(items, safePage, safePageSize, totalCount);
    }

    private async Task<IReadOnlyDictionary<Guid, string>> ResolveActorEmailsAsync(
        IReadOnlyList<StoredAuditEvent> auditEvents,
        CancellationToken cancellationToken)
    {
        var actorIds = auditEvents
            .Where(auditEvent => auditEvent.ActorId is not null)
            .Select(auditEvent => auditEvent.ActorId!.Value)
            .Distinct()
            .ToList();

        if (actorIds.Count == 0)
        {
            return new Dictionary<Guid, string>();
        }

        var actors = await userRepository.FindByIdsAsync(actorIds, cancellationToken);
        return actors.ToDictionary(actor => actor.Id, actor => actor.Email);
    }

    private static AuditEventResponse ToResponse(StoredAuditEvent auditEvent, IReadOnlyDictionary<Guid, string> actorEmailsById)
    {
        string? actorEmail = null;
        if (auditEvent.ActorId is { } actorId && actorEmailsById.TryGetValue(actorId, out var resolvedActorEmail))
        {
            actorEmail = resolvedActorEmail;
        }

        return new AuditEventResponse(
            auditEvent.Id,
            auditEvent.Action,
            auditEvent.ActorId,
            actorEmail,
            auditEvent.ActorRole,
            auditEvent.TargetId,
            auditEvent.TargetType,
            auditEvent.OccurredAt);
    }
}
