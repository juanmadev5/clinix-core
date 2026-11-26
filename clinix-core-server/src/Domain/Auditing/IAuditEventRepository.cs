namespace ClinixCore.Domain.Auditing;

/// <summary>
/// Persists and queries <see cref="StoredAuditEvent"/> rows - the durable, queryable backing for
/// the sys_admin observability panel. Distinct from <see cref="IAuditLogger"/>: that port is what
/// every business service calls to record an action; this repository is only ever used by the
/// Postgres sink behind it (see Infrastructure.Auditing.PersistingAuditLogger) and by the
/// read-only query path serving the panel itself.
/// </summary>
public interface IAuditEventRepository
{
    Task AddAsync(StoredAuditEvent auditEvent, CancellationToken cancellationToken);

    Task<IReadOnlyList<StoredAuditEvent>> ListAsync(AuditEventListFilter filter, int page, int pageSize, CancellationToken cancellationToken);

    Task<int> CountAsync(AuditEventListFilter filter, CancellationToken cancellationToken);
}
