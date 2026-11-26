namespace ClinixCore.Domain.Auditing;

/// <summary>
/// The Postgres-persisted counterpart of <see cref="AuditEvent"/> - the same fields, plus the
/// server-generated <see cref="Id"/>/<see cref="OccurredAt"/> a durable, queryable row needs but a
/// fire-and-forget <see cref="AuditEvent"/> never carried. This is what
/// <see cref="IAuditEventRepository"/>'s query methods return rows of, feeding the sys_admin
/// observability panel's security/access and business-action-traceability views.
/// </summary>
public sealed record StoredAuditEvent(
    Guid Id,
    DateTimeOffset OccurredAt,
    string Action,
    Guid? ActorId,
    Role? ActorRole,
    Guid? TargetId,
    string? TargetType);
