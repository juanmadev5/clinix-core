namespace ClinixCore.Application.SystemMetrics;

/// <summary>
/// Live HTTP request activity: a running total since process start, plus a recent rolling window.
/// </summary>
public sealed record HttpActivityResponse(
    long TotalRequestCount,
    int RecentWindowSeconds,
    int RecentRequestCount,
    double RecentAverageLatencyMs);
