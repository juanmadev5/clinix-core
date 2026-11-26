using ClinixCore.Domain.SystemMetrics;

namespace ClinixCore.Domain.Tests.SystemMetrics;

public sealed class CpuUsageCalculatorTests
{
    [Fact]
    public void Given_SingleProcessorHalfBusy_When_CalculatePercentage_Then_ReturnsFiftyPercent()
    {
        // Given
        var processorTimeDelta = TimeSpan.FromMilliseconds(100);
        var wallTimeDelta = TimeSpan.FromMilliseconds(200);

        // When
        var cpuUsagePercentage = CpuUsageCalculator.CalculatePercentage(processorTimeDelta, wallTimeDelta, processorCount: 1);

        // Then
        Assert.Equal(50, cpuUsagePercentage);
    }

    [Fact]
    public void Given_TwoProcessorsEachFullyBusy_When_CalculatePercentage_Then_NormalizesByProcessorCount()
    {
        // Given - two cores, each saturated for the whole wall-clock window: 200ms of processor
        // time summed across both cores over a 200ms window is 100% busy, not 200%.
        var processorTimeDelta = TimeSpan.FromMilliseconds(200);
        var wallTimeDelta = TimeSpan.FromMilliseconds(100);

        // When
        var cpuUsagePercentage = CpuUsageCalculator.CalculatePercentage(processorTimeDelta, wallTimeDelta, processorCount: 2);

        // Then
        Assert.Equal(100, cpuUsagePercentage);
    }

    [Fact]
    public void Given_ZeroWallTimeDelta_When_CalculatePercentage_Then_ReturnsZero()
    {
        // Given
        var processorTimeDelta = TimeSpan.FromMilliseconds(50);
        var wallTimeDelta = TimeSpan.Zero;

        // When
        var cpuUsagePercentage = CpuUsageCalculator.CalculatePercentage(processorTimeDelta, wallTimeDelta, processorCount: 1);

        // Then
        Assert.Equal(0, cpuUsagePercentage);
    }

    [Fact]
    public void Given_ProcessorTimeExceedingWallTimeDueToMeasurementNoise_When_CalculatePercentage_Then_ClampsToOneHundred()
    {
        // Given - a noisy sample where processor time briefly reads higher than the wall-clock
        // window it was measured against.
        var processorTimeDelta = TimeSpan.FromMilliseconds(250);
        var wallTimeDelta = TimeSpan.FromMilliseconds(200);

        // When
        var cpuUsagePercentage = CpuUsageCalculator.CalculatePercentage(processorTimeDelta, wallTimeDelta, processorCount: 1);

        // Then
        Assert.Equal(100, cpuUsagePercentage);
    }
}
