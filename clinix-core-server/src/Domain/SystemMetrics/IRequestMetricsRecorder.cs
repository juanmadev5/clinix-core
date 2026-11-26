namespace ClinixCore.Domain.SystemMetrics;

/// <summary>
/// Tracks HTTP request activity for the sys_admin live system-metrics snapshot: a running total
/// since process start, plus a recent rolling window of request count and average latency.
/// </summary>
public interface IRequestMetricsRecorder
{
    long TotalRequestCount { get; }

    void RecordRequest(double durationMilliseconds);

    RecentRequestActivity GetRecentActivity();
}
