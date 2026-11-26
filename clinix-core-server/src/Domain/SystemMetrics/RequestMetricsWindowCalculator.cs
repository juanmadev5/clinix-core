namespace ClinixCore.Domain.SystemMetrics;

/// <summary>
/// Pure aggregation of a recent-request rolling window: discards every sample older than the
/// window length measured back from "now", then reports how many requests remain and their average
/// duration. No framework dependency: given the same samples and "now", this always returns the
/// same result, so it needs nothing spun up to unit-test.
/// </summary>
public static class RequestMetricsWindowCalculator
{
    public static RecentRequestActivity Summarize(
        IReadOnlyCollection<RequestMetricsSample> samples,
        DateTimeOffset now,
        TimeSpan windowLength)
    {
        var windowStart = now - windowLength;
        var samplesInWindow = samples.Where(sample => sample.RecordedAt >= windowStart).ToList();

        if (samplesInWindow.Count == 0)
        {
            return new RecentRequestActivity(0, 0);
        }

        var averageDurationMilliseconds = samplesInWindow.Average(sample => sample.DurationMilliseconds);

        return new RecentRequestActivity(samplesInWindow.Count, averageDurationMilliseconds);
    }
}
