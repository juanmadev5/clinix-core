using ClinixCore.Api.RateLimiting;
using Moq;
using StackExchange.Redis;

namespace ClinixCore.Api.Tests.RateLimiting;

public sealed class RedisRateLimitCounterStoreTests
{
    private const int PermitLimit = 10;
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);

    private static (RedisRateLimitCounterStore Store, Mock<IDatabase> DatabaseMock) CreateSut(RedisResult scriptResult)
    {
        var databaseMock = new Mock<IDatabase>();
        databaseMock
            .Setup(database => database.ScriptEvaluateAsync(
                It.IsAny<string>(),
                It.IsAny<RedisKey[]>(),
                It.IsAny<RedisValue[]>(),
                It.IsAny<CommandFlags>()))
            .ReturnsAsync(scriptResult);

        var connectionMultiplexerMock = new Mock<IConnectionMultiplexer>();
        connectionMultiplexerMock
            .Setup(multiplexer => multiplexer.GetDatabase(It.IsAny<int>(), It.IsAny<object>()))
            .Returns(databaseMock.Object);

        return (new RedisRateLimitCounterStore(connectionMultiplexerMock.Object), databaseMock);
    }

    [Fact]
    public async Task Given_ScriptReportsUnderLimit_When_IncrementAsync_Then_PermitIsAcquired()
    {
        // Given
        var scriptResult = RedisResult.Create(new RedisValue[] { 1, 59_000 });
        var (sut, _) = CreateSut(scriptResult);

        // When
        var probe = await sut.IncrementAsync("clinixcore:rate-limit:auth-login:1.2.3.4", PermitLimit, Window);

        // Then
        Assert.True(probe.PermitAcquired);
    }

    [Fact]
    public async Task Given_ScriptReportsAtLimit_When_IncrementAsync_Then_PermitIsNotAcquired()
    {
        // Given
        var scriptResult = RedisResult.Create(new RedisValue[] { 0, 42_000 });
        var (sut, _) = CreateSut(scriptResult);

        // When
        var probe = await sut.IncrementAsync("clinixcore:rate-limit:auth-login:1.2.3.4", PermitLimit, Window);

        // Then
        Assert.False(probe.PermitAcquired);
    }

    [Fact]
    public async Task Given_ScriptReportsAtLimit_When_IncrementAsync_Then_RetryAfterMatchesRemainingTtl()
    {
        // Given
        var scriptResult = RedisResult.Create(new RedisValue[] { 0, 42_000 });
        var (sut, _) = CreateSut(scriptResult);

        // When
        var probe = await sut.IncrementAsync("clinixcore:rate-limit:auth-login:1.2.3.4", PermitLimit, Window);

        // Then
        Assert.Equal(TimeSpan.FromMilliseconds(42_000), probe.RetryAfter);
    }

    [Fact]
    public async Task Given_ScriptReportsNoTtl_When_IncrementAsync_Then_RetryAfterFallsBackToFullWindow()
    {
        // Given - PTTL returns -2 (key missing) or -1 (no expiry); neither should happen in
        // practice, but the counter must still report a sane RetryAfter rather than a
        // negative/zero one.
        var scriptResult = RedisResult.Create(new RedisValue[] { 0, -2 });
        var (sut, _) = CreateSut(scriptResult);

        // When
        var probe = await sut.IncrementAsync("clinixcore:rate-limit:auth-login:1.2.3.4", PermitLimit, Window);

        // Then
        Assert.Equal(Window, probe.RetryAfter);
    }

    [Fact]
    public async Task Given_PermitLimitAndWindow_When_IncrementAsync_Then_PassesThemAsScriptArguments()
    {
        // Given
        var scriptResult = RedisResult.Create(new RedisValue[] { 1, 59_000 });
        var (sut, databaseMock) = CreateSut(scriptResult);
        const string key = "clinixcore:rate-limit:auth-login:1.2.3.4";

        // When
        await sut.IncrementAsync(key, PermitLimit, Window);

        // Then
        databaseMock.Verify(database => database.ScriptEvaluateAsync(
            It.IsAny<string>(),
            It.Is<RedisKey[]>(keys => keys.Length == 1 && keys[0] == key),
            It.Is<RedisValue[]>(values => values.Length == 2
                && values[0] == PermitLimit
                && values[1] == (long)Window.TotalMilliseconds),
            It.IsAny<CommandFlags>()));
    }
}
