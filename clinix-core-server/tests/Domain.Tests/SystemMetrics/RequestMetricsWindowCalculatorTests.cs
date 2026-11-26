using ClinixCore.Domain.SystemMetrics;

namespace ClinixCore.Domain.Tests.SystemMetrics;

public sealed class RequestMetricsWindowCalculatorTests
{
    private static readonly DateTimeOffset Now = new(2026, 1, 1, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Given_NoSamples_When_Summarize_Then_ReturnsZeroCountAndZeroAverage()
    {
        // Given
        var samples = Array.Empty<RequestMetricsSample>();

        // When
        var activity = RequestMetricsWindowCalculator.Summarize(samples, Now, TimeSpan.FromSeconds(60));

        // Then
        Assert.Equal(0, activity.RequestCount);
        Assert.Equal(0, activity.AverageDurationMilliseconds);
    }

    [Fact]
    public void Given_AllSamplesWithinWindow_When_Summarize_Then_ReturnsCountAndAverageOverAllOfThem()
    {
        // Given
        var samples = new[]
        {
            new RequestMetricsSample(Now.AddSeconds(-10), 100),
            new RequestMetricsSample(Now.AddSeconds(-5), 200)
        };

        // When
        var activity = RequestMetricsWindowCalculator.Summarize(samples, Now, TimeSpan.FromSeconds(60));

        // Then
        Assert.Equal(2, activity.RequestCount);
        Assert.Equal(150, activity.AverageDurationMilliseconds);
    }

    [Fact]
    public void Given_SomeSamplesOlderThanWindow_When_Summarize_Then_ExcludesThemFromCountAndAverage()
    {
        // Given - one sample 90 seconds old (outside a 60-second window) and one 10 seconds old.
        var samples = new[]
        {
            new RequestMetricsSample(Now.AddSeconds(-90), 1000),
            new RequestMetricsSample(Now.AddSeconds(-10), 200)
        };

        // When
        var activity = RequestMetricsWindowCalculator.Summarize(samples, Now, TimeSpan.FromSeconds(60));

        // Then
        Assert.Equal(1, activity.RequestCount);
        Assert.Equal(200, activity.AverageDurationMilliseconds);
    }

    [Fact]
    public void Given_SampleExactlyAtWindowBoundary_When_Summarize_Then_IncludesIt()
    {
        // Given - a sample exactly 60 seconds old against a 60-second window.
        var samples = new[] { new RequestMetricsSample(Now.AddSeconds(-60), 300) };

        // When
        var activity = RequestMetricsWindowCalculator.Summarize(samples, Now, TimeSpan.FromSeconds(60));

        // Then
        Assert.Equal(1, activity.RequestCount);
        Assert.Equal(300, activity.AverageDurationMilliseconds);
    }
}
