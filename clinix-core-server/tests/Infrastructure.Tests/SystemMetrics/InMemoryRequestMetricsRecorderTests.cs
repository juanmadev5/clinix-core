using System.Collections.Concurrent;
using System.Reflection;
using ClinixCore.Domain.SystemMetrics;
using ClinixCore.Infrastructure.SystemMetrics;
using Moq;

namespace ClinixCore.Infrastructure.Tests.SystemMetrics;

public sealed class InMemoryRequestMetricsRecorderTests
{
    private static readonly DateTimeOffset UtcNow = new(2026, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private readonly Mock<TimeProvider> _timeProviderMock = new();

    [Fact]
    public void Given_SamplesRecordedPastTheCapWithoutEverReadingRecentActivity_When_RecordRequest_Then_InternalQueueNeverGrowsPastTheCap()
    {
        // Given - a fixed clock, so nothing ages out of the rolling window on its own; only the hard
        // cap can keep the queue bounded here.
        _timeProviderMock.Setup(provider => provider.GetUtcNow()).Returns(UtcNow);
        var sut = new InMemoryRequestMetricsRecorder(_timeProviderMock.Object);
        const int samplesPastTheCap = SystemMetricsDefaults.MaxRecentSampleCount + 500;

        // When - recording well past the cap, never calling GetRecentActivity in between.
        for (var sampleIndex = 0; sampleIndex < samplesPastTheCap; sampleIndex++)
        {
            sut.RecordRequest(durationMilliseconds: 10);
        }

        // Then
        Assert.Equal(samplesPastTheCap, sut.TotalRequestCount);
        Assert.Equal(SystemMetricsDefaults.MaxRecentSampleCount, GetRecentSampleCount(sut));
    }

    [Fact]
    public void Given_ASampleOlderThanTheWindowAndANewerOne_When_GetRecentActivity_Then_ReturnsCountAndAverageExcludingTheOldOne()
    {
        // Given - a clock that advances between recordings, so the first sample ages out of the
        // 60-second rolling window by the time the second one is recorded.
        var currentTime = UtcNow;
        _timeProviderMock.Setup(provider => provider.GetUtcNow()).Returns(() => currentTime);
        var sut = new InMemoryRequestMetricsRecorder(_timeProviderMock.Object);

        sut.RecordRequest(durationMilliseconds: 1000);
        currentTime = currentTime.AddSeconds(SystemMetricsDefaults.RecentActivityWindowSeconds + 1);
        sut.RecordRequest(durationMilliseconds: 200);

        // When
        var activity = sut.GetRecentActivity();

        // Then
        Assert.Equal(2, sut.TotalRequestCount);
        Assert.Equal(1, activity.RequestCount);
        Assert.Equal(200, activity.AverageDurationMilliseconds);
    }

    // The queue's internal size isn't part of IRequestMetricsRecorder's public contract - only
    // GetRecentActivity's already-trimmed result is - but proving the cap is enforced on write
    // (not just masked by the trim GetRecentActivity itself performs on read) needs to inspect it
    // directly.
    private static int GetRecentSampleCount(InMemoryRequestMetricsRecorder recorder)
    {
        var field = typeof(InMemoryRequestMetricsRecorder).GetField("recentSamples", BindingFlags.NonPublic | BindingFlags.Instance)
            ?? throw new InvalidOperationException("Expected a private 'recentSamples' field.");
        var queue = (ConcurrentQueue<RequestMetricsSample>)field.GetValue(recorder)!;
        return queue.Count;
    }
}
