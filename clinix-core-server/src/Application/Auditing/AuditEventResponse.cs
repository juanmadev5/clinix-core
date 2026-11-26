using ClinixCore.Domain;

namespace ClinixCore.Application.Auditing;

/// <summary>
/// Wire shape of a single persisted audit event, returned by GET /api/v1/sys-admin/audit-events.
/// </summary>
public sealed record AuditEventResponse(
    Guid Id,
    string Action,
    Guid? ActorId,
    Role? ActorRole,
    Guid? TargetId,
    string? TargetType,
    DateTimeOffset OccurredAt);
