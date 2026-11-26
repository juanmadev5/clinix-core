namespace ClinixCore.Domain.SystemMetrics;

/// <summary>
/// How many requests landed within the recent rolling window, and their average duration.
/// </summary>
public readonly record struct RecentRequestActivity(int RequestCount, double AverageDurationMilliseconds);
