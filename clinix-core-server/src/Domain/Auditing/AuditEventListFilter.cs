namespace ClinixCore.Domain.Auditing;

/// <summary>
/// Criteria for querying persisted audit events - every field optional, narrowing the result as
/// each is supplied. <see cref="ActionPrefix"/> matches by prefix, not exact equality (e.g.
/// "auth." returns every auth-related action), so a single field covers both an exact-action
/// lookup and a whole-feature-family lookup without a second field.
/// </summary>
public sealed record AuditEventListFilter(string? ActionPrefix, Guid? ActorId, DateTimeOffset? From, DateTimeOffset? To);
