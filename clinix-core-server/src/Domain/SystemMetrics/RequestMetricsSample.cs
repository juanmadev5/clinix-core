namespace ClinixCore.Domain.SystemMetrics;

/// <summary>
/// A single recorded HTTP request: when it finished and how long it took.
/// </summary>
public readonly record struct RequestMetricsSample(DateTimeOffset RecordedAt, double DurationMilliseconds);
