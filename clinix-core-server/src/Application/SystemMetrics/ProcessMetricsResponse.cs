namespace ClinixCore.Application.SystemMetrics;

/// <summary>
/// Live resource-usage snapshot of the running server process.
/// </summary>
public sealed record ProcessMetricsResponse(
    double CpuUsagePercentage,
    double WorkingSetMemoryMb,
    double GcHeapSizeMb,
    int ThreadCount,
    double UptimeSeconds);
