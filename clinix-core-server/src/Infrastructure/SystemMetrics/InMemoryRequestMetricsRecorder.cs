using System.Collections.Concurrent;
using ClinixCore.Domain.SystemMetrics;

namespace ClinixCore.Infrastructure.SystemMetrics;

/// <summary>
/// Thread-safe, in-memory tracker of HTTP request activity for the sys_admin live system-metrics
/// snapshot. A single instance lives for the whole process (singleton), fed by every request
/// through RequestMetricsMiddleware. Samples are trimmed to the rolling window (and to a hard count
/// cap, as a backstop independent of timing) on both write and read, so the queue can never grow
/// unbounded even if GetRecentActivity is never called.
/// </summary>
public sealed class InMemoryRequestMetricsRecorder(TimeProvider timeProvider) : IRequestMetricsRecorder
{
    private static readonly TimeSpan RecentActivityWindow = TimeSpan.FromSeconds(SystemMetricsDefaults.RecentActivityWindowSeconds);

    private readonly ConcurrentQueue<RequestMetricsSample> recentSamples = new();
    private long totalRequestCount;

    public long TotalRequestCount => Interlocked.Read(ref totalRequestCount);

    public void RecordRequest(double durationMilliseconds)
    {
        Interlocked.Increment(ref totalRequestCount);
        recentSamples.Enqueue(new RequestMetricsSample(timeProvider.GetUtcNow(), durationMilliseconds));
        TrimSamples();
    }

    public RecentRequestActivity GetRecentActivity()
    {
        TrimSamples();

        return RequestMetricsWindowCalculator.Summarize(recentSamples.ToArray(), timeProvider.GetUtcNow(), RecentActivityWindow);
    }

    private void TrimSamples()
    {
        var windowStart = timeProvider.GetUtcNow() - RecentActivityWindow;

        while (recentSamples.TryPeek(out var oldestSample) && oldestSample.RecordedAt < windowStart)
        {
            recentSamples.TryDequeue(out _);
        }

        while (recentSamples.Count > SystemMetricsDefaults.MaxRecentSampleCount)
        {
            recentSamples.TryDequeue(out _);
        }
    }
}
