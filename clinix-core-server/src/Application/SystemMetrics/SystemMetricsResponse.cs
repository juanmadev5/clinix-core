namespace ClinixCore.Application.SystemMetrics;

/// <summary>
/// Wire shape of a live system-health snapshot, returned by GET /api/v1/sys-admin/system-metrics.
/// </summary>
public sealed record SystemMetricsResponse(ProcessMetricsResponse Process, HttpActivityResponse HttpActivity);
