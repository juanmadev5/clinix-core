namespace ClinixCore.Domain.SystemMetrics;

/// <summary>
/// Pure calculation of a process's CPU usage percentage from two point-in-time samples of its
/// cumulative processor time: the share of elapsed wall-clock time actually spent on CPU,
/// normalized by the number of logical processors available - since processor time sums across
/// every core, two cores each busy half the time would otherwise read as 100% instead of 50%. No
/// framework dependency: given the same two samples, this always returns the same result.
/// </summary>
public static class CpuUsageCalculator
{
    public static double CalculatePercentage(TimeSpan processorTimeDelta, TimeSpan wallTimeDelta, int processorCount)
    {
        if (wallTimeDelta <= TimeSpan.Zero || processorCount <= 0)
        {
            return 0;
        }

        var rawPercentage = processorTimeDelta.TotalMilliseconds / (wallTimeDelta.TotalMilliseconds * processorCount) * 100;

        return Math.Clamp(rawPercentage, 0, 100);
    }
}
