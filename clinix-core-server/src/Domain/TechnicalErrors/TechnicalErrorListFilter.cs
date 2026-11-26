namespace ClinixCore.Domain.TechnicalErrors;

/// <summary>
/// Criteria for querying persisted technical errors - every field optional, narrowing the result
/// as each is supplied.
/// </summary>
public sealed record TechnicalErrorListFilter(DateTimeOffset? From, DateTimeOffset? To);
