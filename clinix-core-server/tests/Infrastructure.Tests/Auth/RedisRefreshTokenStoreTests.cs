using ClinixCore.Domain.Auth;
using ClinixCore.Infrastructure.Auth;
using Moq;
using StackExchange.Redis;

namespace ClinixCore.Infrastructure.Tests.Auth;

public sealed class RedisRefreshTokenStoreTests
{
    private static readonly DateTimeOffset UtcNow = new(2026, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private readonly Mock<IDatabase> _databaseMock = new();
    private readonly RedisRefreshTokenStore _sut;

    public RedisRefreshTokenStoreTests()
    {
        var connectionMultiplexerMock = new Mock<IConnectionMultiplexer>();
        connectionMultiplexerMock
            .Setup(multiplexer => multiplexer.GetDatabase(It.IsAny<int>(), It.IsAny<object>()))
            .Returns(_databaseMock.Object);

        var timeProviderMock = new Mock<TimeProvider>();
        timeProviderMock.Setup(provider => provider.GetUtcNow()).Returns(UtcNow);

        _sut = new RedisRefreshTokenStore(connectionMultiplexerMock.Object, timeProviderMock.Object);
    }

    private void SetUpScriptEvaluate(RedisResult scriptResult)
    {
        _databaseMock
            .Setup(database => database.ScriptEvaluateAsync(
                It.IsAny<string>(),
                It.IsAny<RedisKey[]>(),
                It.IsAny<RedisValue[]>(),
                It.IsAny<CommandFlags>()))
            .ReturnsAsync(scriptResult);
    }

    [Fact]
    public async Task Given_MalformedToken_When_RotateAsync_Then_ThrowsRefreshTokenInvalidExceptionWithoutCallingRedis()
    {
        // Given - no "." separator, so there's no session id to even look up.
        const string malformedToken = "not-a-valid-refresh-token";

        // When
        var act = () => _sut.RotateAsync(malformedToken, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<RefreshTokenInvalidException>(act);
        _databaseMock.Verify(
            database => database.ScriptEvaluateAsync(
                It.IsAny<string>(), It.IsAny<RedisKey[]>(), It.IsAny<RedisValue[]>(), It.IsAny<CommandFlags>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_UnknownOrExpiredSession_When_RotateAsync_Then_ThrowsRefreshTokenInvalidException()
    {
        // Given
        SetUpScriptEvaluate(RedisResult.Create(new RedisValue[] { "0", "", "" }));
        var presentedToken = $"{Guid.NewGuid():D}.some-secret";

        // When
        var act = () => _sut.RotateAsync(presentedToken, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<RefreshTokenInvalidException>(act);
    }

    [Fact]
    public async Task Given_AlreadyRotatedAwayToken_When_RotateAsync_Then_ThrowsRefreshTokenReusedExceptionWithTheSessionUserId()
    {
        // Given
        var sessionUserId = Guid.NewGuid();
        SetUpScriptEvaluate(RedisResult.Create(new RedisValue[] { "2", sessionUserId.ToString("D"), "" }));
        var presentedToken = $"{Guid.NewGuid():D}.a-stale-secret";

        // When
        var act = () => _sut.RotateAsync(presentedToken, CancellationToken.None);

        // Then
        var exception = await Assert.ThrowsAsync<RefreshTokenReusedException>(act);
        Assert.Equal(sessionUserId, exception.UserId);
    }

    [Fact]
    public async Task Given_CurrentToken_When_RotateAsync_Then_ReturnsANewTokenForTheSameUserAtTheReportedExpiry()
    {
        // Given
        var sessionUserId = Guid.NewGuid();
        var expiresAt = DateTimeOffset.UtcNow.AddDays(7);
        SetUpScriptEvaluate(RedisResult.Create(
            new RedisValue[] { "1", sessionUserId.ToString("D"), expiresAt.ToUnixTimeSeconds().ToString() }));
        var presentedToken = $"{Guid.NewGuid():D}.the-current-secret";

        // When
        var rotated = await _sut.RotateAsync(presentedToken, CancellationToken.None);

        // Then
        Assert.Equal(sessionUserId, rotated.UserId);
        Assert.NotEqual(presentedToken, rotated.Token);
        Assert.Equal(expiresAt.ToUnixTimeSeconds(), rotated.ExpiresAt.ToUnixTimeSeconds());
    }

    [Fact]
    public async Task Given_NewLogin_When_IssueAsync_Then_StoresASessionAndReturnsATokenForThatUserAtTheConfiguredLifetime()
    {
        // Given
        var userId = Guid.NewGuid();

        // When
        var issued = await _sut.IssueAsync(userId, CancellationToken.None);

        // Then
        Assert.Equal(userId, issued.UserId);
        Assert.Equal((UtcNow + RefreshTokenDefaults.Lifetime).ToUnixTimeSeconds(), issued.ExpiresAt.ToUnixTimeSeconds());
        _databaseMock.Verify(
            database => database.StringSetAsync(It.IsAny<RedisKey>(), It.IsAny<RedisValue>(), It.IsAny<TimeSpan?>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_MalformedToken_When_RevokeAsync_Then_ReturnsNullWithoutCallingRedis()
    {
        // Given - no "." separator, so there's no session id to even look up.
        const string malformedToken = "not-a-valid-refresh-token";

        // When
        var revokedUserId = await _sut.RevokeAsync(malformedToken, CancellationToken.None);

        // Then
        Assert.Null(revokedUserId);
        _databaseMock.Verify(
            database => database.ScriptEvaluateAsync(
                It.IsAny<string>(), It.IsAny<RedisKey[]>(), It.IsAny<RedisValue[]>(), It.IsAny<CommandFlags>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_WellFormedTokenWithNoMatchingSession_When_RevokeAsync_Then_ReturnsNullWithoutRemovingFromTheUserSessionSet()
    {
        // Given
        SetUpScriptEvaluate(RedisResult.Create(new RedisValue[] { "0", "" }));
        var presentedToken = $"{Guid.NewGuid():D}.some-secret";

        // When
        var revokedUserId = await _sut.RevokeAsync(presentedToken, CancellationToken.None);

        // Then
        Assert.Null(revokedUserId);
        _databaseMock.Verify(database => database.SetRemoveAsync(It.IsAny<RedisKey>(), It.IsAny<RedisValue>(), It.IsAny<CommandFlags>()), Times.Never);
    }

    [Fact]
    public async Task Given_LiveSessionButWrongOrStaleSecret_When_RevokeAsync_Then_ReturnsNullWithoutEndingTheSession()
    {
        // Given - the script itself always reports a secret mismatch the same way as "no session
        // found" (status "0") - this asserts the store correctly interprets that status, not
        // Redis's own Lua execution.
        SetUpScriptEvaluate(RedisResult.Create(new RedisValue[] { "0", "" }));
        var presentedToken = $"{Guid.NewGuid():D}.a-stale-secret";

        // When
        var revokedUserId = await _sut.RevokeAsync(presentedToken, CancellationToken.None);

        // Then
        Assert.Null(revokedUserId);
        _databaseMock.Verify(database => database.SetRemoveAsync(It.IsAny<RedisKey>(), It.IsAny<RedisValue>(), It.IsAny<CommandFlags>()), Times.Never);
    }

    [Fact]
    public async Task Given_WellFormedTokenWithALiveSession_When_RevokeAsync_Then_RemovesTheSessionFromTheUserSetAndReturnsItsUserId()
    {
        // Given
        var sessionUserId = Guid.NewGuid();
        SetUpScriptEvaluate(RedisResult.Create(new RedisValue[] { "1", sessionUserId.ToString("D") }));
        var presentedToken = $"{Guid.NewGuid():D}.a-current-secret";

        // When
        var revokedUserId = await _sut.RevokeAsync(presentedToken, CancellationToken.None);

        // Then
        Assert.Equal(sessionUserId, revokedUserId);
        _databaseMock.Verify(database => database.SetRemoveAsync(It.IsAny<RedisKey>(), It.IsAny<RedisValue>(), It.IsAny<CommandFlags>()), Times.Once);
    }

    [Fact]
    public async Task Given_UserWithTrackedSessions_When_RevokeAllAsync_Then_DeletesEverySessionKeyAndTheUserSessionSet()
    {
        // Given
        var userId = Guid.NewGuid();
        var firstSessionId = Guid.NewGuid();
        var secondSessionId = Guid.NewGuid();
        _databaseMock
            .Setup(database => database.SetMembersAsync(It.IsAny<RedisKey>(), It.IsAny<CommandFlags>()))
            .ReturnsAsync(new RedisValue[] { firstSessionId.ToString("D"), secondSessionId.ToString("D") });

        // When
        await _sut.RevokeAllAsync(userId, CancellationToken.None);

        // Then - the session keys plus the user-sessions set key itself, 3 keys in one call.
        _databaseMock.Verify(
            database => database.KeyDeleteAsync(It.Is<RedisKey[]>(keys => keys.Length == 3), It.IsAny<CommandFlags>()),
            Times.Once);
    }
}
