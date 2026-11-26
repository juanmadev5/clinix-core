namespace ClinixCore.Application.SystemMetrics;

public interface ISystemMetricsService
{
    Task<SystemMetricsResponse> GetSnapshotAsync(CancellationToken cancellationToken);
}
