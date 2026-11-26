namespace ClinixCore.Domain.SystemMetrics;

/// <summary>
/// Shared constants for the sys_admin live system-metrics snapshot, used by both the recorder that
/// tracks HTTP request activity and the service that reports it.
/// </summary>
public static class SystemMetricsDefaults
{
    public const int RecentActivityWindowSeconds = 60;

    public const int CpuSampleWindowMilliseconds = 200;

    // A backstop independent of the rolling window's own time-based trimming, in case a request-rate
    // spike within the window fills the queue faster than it ages out. Generous enough that normal
    // traffic never hits it.
    public const int MaxRecentSampleCount = 100_000;
}
