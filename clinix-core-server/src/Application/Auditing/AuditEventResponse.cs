using ClinixCore.Domain;

namespace ClinixCore.Application.Auditing;

/// <summary>
/// Wire shape of a single persisted audit event, returned by GET /api/v1/audit-events.
/// <see cref="ActorEmail"/> is the actor account's current email, resolved at read time so the
/// audit viewer can show who acted without a second lookup - null whenever <see cref="ActorId"/>
/// is null (e.g. a login attempt for an unknown email) or no longer resolves to an account.
/// </summary>
public sealed record AuditEventResponse(
    Guid Id,
    string Action,
    Guid? ActorId,
    string? ActorEmail,
    Role? ActorRole,
    Guid? TargetId,
    string? TargetType,
    DateTimeOffset OccurredAt);
