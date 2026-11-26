using ClinixCore.Domain.Auditing;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.Auditing;

public sealed class AuditEventRepository(ClinixCoreDbContext dbContext) : IAuditEventRepository
{
    public async Task AddAsync(StoredAuditEvent auditEvent, CancellationToken cancellationToken)
    {
        await dbContext.AuditEvents.AddAsync(auditEvent, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<StoredAuditEvent>> ListAsync(AuditEventListFilter filter, int page, int pageSize, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.AuditEvents, filter)
            .OrderByDescending(auditEvent => auditEvent.OccurredAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(AuditEventListFilter filter, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.AuditEvents, filter).CountAsync(cancellationToken);

    private static IQueryable<StoredAuditEvent> ApplyFilter(IQueryable<StoredAuditEvent> auditEvents, AuditEventListFilter filter)
    {
        if (filter.ActionPrefix is { } actionPrefix)
        {
            auditEvents = auditEvents.Where(auditEvent => auditEvent.Action.StartsWith(actionPrefix));
        }

        if (filter.ActorId is { } actorId)
        {
            auditEvents = auditEvents.Where(auditEvent => auditEvent.ActorId == actorId);
        }

        if (filter.From is { } from)
        {
            auditEvents = auditEvents.Where(auditEvent => auditEvent.OccurredAt >= from);
        }

        if (filter.To is { } to)
        {
            auditEvents = auditEvents.Where(auditEvent => auditEvent.OccurredAt <= to);
        }

        return auditEvents;
    }
}
