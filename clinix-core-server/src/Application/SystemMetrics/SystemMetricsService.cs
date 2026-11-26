using System.Diagnostics;
using ClinixCore.Domain.SystemMetrics;

namespace ClinixCore.Application.SystemMetrics;

/// <summary>
/// Live system-health snapshot for the sys_admin observability panel: process resource usage,
/// sampled directly from the OS on every call, plus the HTTP request activity already tracked by
/// <see cref="IRequestMetricsRecorder"/>. Nothing here is persisted - it's a point-in-time reading,
/// not historical data.
/// </summary>
public sealed class SystemMetricsService(IRequestMetricsRecorder requestMetricsRecorder, TimeProvider timeProvider) : ISystemMetricsService
{
    private static readonly TimeSpan CpuSampleWindow = TimeSpan.FromMilliseconds(SystemMetricsDefaults.CpuSampleWindowMilliseconds);

    public async Task<SystemMetricsResponse> GetSnapshotAsync(CancellationToken cancellationToken)
    {
        using var currentProcess = Process.GetCurrentProcess();

        var cpuUsagePercentage = await SampleCpuUsagePercentageAsync(currentProcess, cancellationToken);

        var processMetrics = new ProcessMetricsResponse(
            cpuUsagePercentage,
            BytesToMegabytes(currentProcess.WorkingSet64),
            BytesToMegabytes(GC.GetTotalMemory(forceFullCollection: false)),
            currentProcess.Threads.Count,
            (timeProvider.GetUtcNow() - currentProcess.StartTime.ToUniversalTime()).TotalSeconds);

        var recentActivity = requestMetricsRecorder.GetRecentActivity();
        var httpActivity = new HttpActivityResponse(
            requestMetricsRecorder.TotalRequestCount,
            SystemMetricsDefaults.RecentActivityWindowSeconds,
            recentActivity.RequestCount,
            recentActivity.AverageDurationMilliseconds);

        return new SystemMetricsResponse(processMetrics, httpActivity);
    }

    private static async Task<double> SampleCpuUsagePercentageAsync(Process process, CancellationToken cancellationToken)
    {
        var initialProcessorTime = process.TotalProcessorTime;
        var sampleStartedAt = Stopwatch.GetTimestamp();

        await Task.Delay(CpuSampleWindow, cancellationToken);

        process.Refresh();
        var processorTimeDelta = process.TotalProcessorTime - initialProcessorTime;
        var wallTimeDelta = Stopwatch.GetElapsedTime(sampleStartedAt);

        return CpuUsageCalculator.CalculatePercentage(processorTimeDelta, wallTimeDelta, Environment.ProcessorCount);
    }

    private static double BytesToMegabytes(long bytes) => bytes / (1024d * 1024d);
}
