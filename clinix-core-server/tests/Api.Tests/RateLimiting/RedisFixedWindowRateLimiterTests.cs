using System.Threading.RateLimiting;
using ClinixCore.Api.RateLimiting;
using Moq;

namespace ClinixCore.Api.Tests.RateLimiting;

public sealed class RedisFixedWindowRateLimiterTests
{
    private const int PermitLimit = 10;
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);

    private static RedisFixedWindowRateLimiter CreateSut(RateLimitProbe probe)
    {
        var counterStoreMock = new Mock<IRateLimitCounterStore>();
        counterStoreMock
            .Setup(store => store.IncrementAsync(It.IsAny<string>(), PermitLimit, Window))
            .ReturnsAsync(probe);

        return new RedisFixedWindowRateLimiter("clinixcore:rate-limit:auth-login:1.2.3.4", PermitLimit, Window, counterStoreMock.Object);
    }

    [Fact]
    public void Given_CounterStoreAcquiresPermit_When_AttemptAcquire_Then_LeaseIsAcquired()
    {
        // Given
        var sut = CreateSut(new RateLimitProbe(PermitAcquired: true, RetryAfter: TimeSpan.Zero));

        // When
        var lease = sut.AttemptAcquire(1);

        // Then
        Assert.True(lease.IsAcquired);
    }

    [Fact]
    public void Given_CounterStoreDeniesPermit_When_AttemptAcquire_Then_LeaseIsNotAcquired()
    {
        // Given
        var sut = CreateSut(new RateLimitProbe(PermitAcquired: false, RetryAfter: TimeSpan.FromSeconds(42)));

        // When
        var lease = sut.AttemptAcquire(1);

        // Then
        Assert.False(lease.IsAcquired);
    }

    [Fact]
    public void Given_CounterStoreDeniesPermit_When_AttemptAcquire_Then_LeaseCarriesRetryAfterMetadata()
    {
        // Given
        var expectedRetryAfter = TimeSpan.FromSeconds(42);
        var sut = CreateSut(new RateLimitProbe(PermitAcquired: false, expectedRetryAfter));

        // When
        var lease = sut.AttemptAcquire(1);

        // Then
        Assert.True(lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter));
        Assert.Equal(expectedRetryAfter, retryAfter);
    }

    [Fact]
    public async Task Given_CounterStoreAcquiresPermit_When_AcquireAsync_Then_LeaseIsAcquired()
    {
        // Given
        var sut = CreateSut(new RateLimitProbe(PermitAcquired: true, RetryAfter: TimeSpan.Zero));

        // When
        var lease = await sut.AcquireAsync(1);

        // Then
        Assert.True(lease.IsAcquired);
    }
}
