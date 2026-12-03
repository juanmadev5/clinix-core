using ClinixCore.Application.Auth;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Auth;

public sealed class RefreshTokenServiceTests
{
    private readonly Mock<IRefreshTokenStore> _refreshTokenStoreMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<ITokenIssuer> _tokenIssuerMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly RefreshTokenService _sut;

    public RefreshTokenServiceTests()
    {
        _sut = new RefreshTokenService(
            _refreshTokenStoreMock.Object,
            _userRepositoryMock.Object,
            _tokenIssuerMock.Object,
            _auditLoggerMock.Object);
    }

    [Fact]
    public async Task Given_SuccessfulRotationAndActiveUser_When_RefreshAsync_Then_ReturnsFreshAccessTokenAndRotatedRefreshToken()
    {
        // Given
        var storedUser = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null);
        var rotated = new RefreshTokenIssuedToken(storedUser.Id, "rotated-refresh-token", DateTimeOffset.UtcNow.AddDays(7));

        _refreshTokenStoreMock
            .Setup(store => store.RotateAsync("presented-refresh-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(rotated);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(storedUser.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _tokenIssuerMock
            .Setup(issuer => issuer.Issue(storedUser))
            .Returns("issued-access-token");

        // When
        var result = await _sut.RefreshAsync("presented-refresh-token", CancellationToken.None);

        // Then
        Assert.Equal("issued-access-token", result.AccessToken);
        Assert.Equal(rotated.Token, result.RefreshToken);
        Assert.Equal(rotated.ExpiresAt, result.RefreshTokenExpiresAt);
        Assert.False(result.MustChangePassword);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_ActiveUserWithAPendingPasswordChange_When_RefreshAsync_Then_ResultIsFlaggedAsMustChangePassword()
    {
        // Given
        var storedUser = new User(
            Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null,
            isActive: true, mustChangePassword: true, passwordResetAt: DateTimeOffset.UtcNow);
        var rotated = new RefreshTokenIssuedToken(storedUser.Id, "rotated-refresh-token", DateTimeOffset.UtcNow.AddDays(7));

        _refreshTokenStoreMock
            .Setup(store => store.RotateAsync("presented-refresh-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(rotated);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(storedUser.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _tokenIssuerMock
            .Setup(issuer => issuer.Issue(storedUser))
            .Returns("issued-access-token");

        // When
        var result = await _sut.RefreshAsync("presented-refresh-token", CancellationToken.None);

        // Then
        Assert.True(result.MustChangePassword);
    }

    [Fact]
    public async Task Given_StoreThrowsReusedException_When_RefreshAsync_Then_RethrowsAndLogsReuseDetectedWithTheLookedUpActorRole()
    {
        // Given
        var sessionUser = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null);
        var reusedException = new RefreshTokenReusedException(sessionUser.Id);

        _refreshTokenStoreMock
            .Setup(store => store.RotateAsync("reused-refresh-token", It.IsAny<CancellationToken>()))
            .ThrowsAsync(reusedException);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(sessionUser.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(sessionUser);

        // When
        var act = () => _sut.RefreshAsync("reused-refresh-token", CancellationToken.None);

        // Then
        var thrown = await Assert.ThrowsAsync<RefreshTokenReusedException>(act);
        Assert.Same(reusedException, thrown);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.RefreshTokenReuseDetected
                && auditEvent.ActorId == sessionUser.Id
                && auditEvent.ActorRole == sessionUser.Role)),
            Times.Once);
    }

    [Fact]
    public async Task Given_StoreThrowsReusedExceptionAndTheUserRecordIsGone_When_RefreshAsync_Then_RethrowsAndLogsReuseDetectedWithoutAnActorRole()
    {
        // Given
        var sessionUserId = Guid.NewGuid();
        var reusedException = new RefreshTokenReusedException(sessionUserId);

        _refreshTokenStoreMock
            .Setup(store => store.RotateAsync("reused-refresh-token", It.IsAny<CancellationToken>()))
            .ThrowsAsync(reusedException);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(sessionUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.RefreshAsync("reused-refresh-token", CancellationToken.None);

        // Then
        var thrown = await Assert.ThrowsAsync<RefreshTokenReusedException>(act);
        Assert.Same(reusedException, thrown);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.RefreshTokenReuseDetected
                && auditEvent.ActorId == sessionUserId
                && auditEvent.ActorRole == null)),
            Times.Once);
    }

    [Fact]
    public async Task Given_RotationSucceedsButUserNoLongerExists_When_RefreshAsync_Then_ThrowsAccountDeactivatedException()
    {
        // Given
        var rotated = new RefreshTokenIssuedToken(Guid.NewGuid(), "rotated-refresh-token", DateTimeOffset.UtcNow.AddDays(7));

        _refreshTokenStoreMock
            .Setup(store => store.RotateAsync("presented-refresh-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(rotated);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(rotated.UserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.RefreshAsync("presented-refresh-token", CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AccountDeactivatedException>(act);
    }

    [Fact]
    public async Task Given_RotationSucceedsButUserIsDeactivated_When_RefreshAsync_Then_ThrowsAccountDeactivatedException()
    {
        // Given
        var storedUser = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null, isActive: false);
        var rotated = new RefreshTokenIssuedToken(storedUser.Id, "rotated-refresh-token", DateTimeOffset.UtcNow.AddDays(7));

        _refreshTokenStoreMock
            .Setup(store => store.RotateAsync("presented-refresh-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(rotated);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(storedUser.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);

        // When
        var act = () => _sut.RefreshAsync("presented-refresh-token", CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AccountDeactivatedException>(act);
    }

    [Fact]
    public async Task Given_StoreRevokesALiveSession_When_LogoutAsync_Then_LogsLogoutSucceededWithTheRevokedUserId()
    {
        // Given
        var revokedUserId = Guid.NewGuid();
        _refreshTokenStoreMock
            .Setup(store => store.RevokeAsync("live-refresh-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(revokedUserId);

        // When
        await _sut.LogoutAsync("live-refresh-token", CancellationToken.None);

        // Then
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.LogoutSucceeded && auditEvent.ActorId == revokedUserId)),
            Times.Once);
    }

    [Fact]
    public async Task Given_StoreHasNothingToRevoke_When_LogoutAsync_Then_DoesNotLogAnything()
    {
        // Given
        _refreshTokenStoreMock
            .Setup(store => store.RevokeAsync("already-logged-out-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync((Guid?)null);

        // When
        await _sut.LogoutAsync("already-logged-out-token", CancellationToken.None);

        // Then
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }
}
