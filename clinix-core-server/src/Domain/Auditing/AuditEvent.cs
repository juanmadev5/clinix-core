namespace ClinixCore.Domain.Auditing;

/// <summary>
/// A single, already-sanitized business-action audit record - "who did what to what" - feeding
/// the sys_admin observability panel's security/access-event and business-action-traceability
/// view. Deliberately shaped so a password, hash, token, or raw clinical
/// value (diagnoses, prescriptions, attachments) can never be attached to it: every field is a
/// <see cref="Guid"/>, a <see cref="Role"/>, or a short, stable, machine-parseable string
/// identifier - never a free-text or secret-shaped field. There is intentionally no open-ended
/// metadata bag (an <c>object?</c>/<c>Dictionary&lt;string, object&gt;</c>) a future caller could
/// carelessly stuff a secret into - any further context a caller needs must be its own explicit,
/// clearly-safe field added here, not a generic bag.
/// </summary>
public sealed record AuditEvent(string Action, Guid? ActorId, Role? ActorRole, Guid? TargetId, string? TargetType);
