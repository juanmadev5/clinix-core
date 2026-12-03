using ClinixCore.Application.Auth;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Auth;

public sealed class AuthenticationServiceTests
{
    private static readonly DateTimeOffset UtcNow = new(2026, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IPasswordHasher> _passwordHasherMock = new();
    private readonly Mock<ITokenIssuer> _tokenIssuerMock = new();
    private readonly Mock<IRefreshTokenStore> _refreshTokenStoreMock = new();
    private readonly Mock<TimeProvider> _timeProviderMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly AuthenticationService _sut;

    public AuthenticationServiceTests()
    {
        _timeProviderMock.Setup(provider => provider.GetUtcNow()).Returns(UtcNow);
        _refreshTokenStoreMock
            .Setup(store => store.IssueAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Guid userId, CancellationToken _) => new RefreshTokenIssuedToken(userId, "issued-refresh-token", UtcNow.AddDays(7)));
        _sut = new AuthenticationService(
            _userRepositoryMock.Object,
            _passwordHasherMock.Object,
            _tokenIssuerMock.Object,
            _refreshTokenStoreMock.Object,
            _timeProviderMock.Object,
            _auditLoggerMock.Object);
    }

    private static User UserPendingPasswordChange(DateTimeOffset passwordResetAt, string email = "medic@example.com") =>
        new(
            Guid.NewGuid(),
            "Mary",
            "Medic",
            email,
            "stored-hash",
            Role.Medic,
            createdBy: null,
            isActive: true,
            mustChangePassword: true,
            passwordResetAt: passwordResetAt);

    [Fact]
    public async Task Given_ValidCredentials_When_LoginAsync_Then_ReturnsIssuedAccessToken()
    {
        // Given
        var storedUser = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null);
        var request = new LoginRequest(storedUser.Email, "correct-password");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.Password, storedUser.PasswordHash))
            .Returns(true);
        _tokenIssuerMock
            .Setup(issuer => issuer.Issue(storedUser))
            .Returns("issued-access-token");

        // When
        var response = await _sut.LoginAsync(request, CancellationToken.None);

        // Then
        Assert.Equal("issued-access-token", response.AccessToken);
        Assert.False(response.MustChangePassword);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.LoginSucceeded && auditEvent.ActorId == storedUser.Id && auditEvent.ActorRole == storedUser.Role)),
            Times.Once);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Once);
    }

    [Fact]
    public async Task Given_ValidCredentials_When_LoginAsync_Then_AlsoIssuesARefreshTokenForTheSameUser()
    {
        // Given
        var storedUser = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null);
        var request = new LoginRequest(storedUser.Email, "correct-password");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.Password, storedUser.PasswordHash))
            .Returns(true);
        _tokenIssuerMock
            .Setup(issuer => issuer.Issue(storedUser))
            .Returns("issued-access-token");

        // When
        var response = await _sut.LoginAsync(request, CancellationToken.None);

        // Then
        Assert.Equal("issued-refresh-token", response.RefreshToken);
        _refreshTokenStoreMock.Verify(store => store.IssueAsync(storedUser.Id, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Given_WrongPassword_When_LoginAsync_Then_ThrowsInvalidCredentialsException()
    {
        // Given
        var storedUser = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null);
        var request = new LoginRequest(storedUser.Email, "wrong-password");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.Password, storedUser.PasswordHash))
            .Returns(false);

        // When
        var act = () => _sut.LoginAsync(request, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.LoginFailed && auditEvent.ActorId == storedUser.Id && auditEvent.ActorRole == storedUser.Role)),
            Times.Once);
    }

    [Fact]
    public async Task Given_UnknownEmail_When_LoginAsync_Then_ThrowsSameInvalidCredentialsExceptionAsWrongPassword()
    {
        // Given
        var request = new LoginRequest("unknown@example.com", "any-password");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.LoginAsync(request, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.LoginFailed && auditEvent.ActorId == null && auditEvent.ActorRole == null)),
            Times.Once);
    }

    [Fact]
    public async Task Given_UnknownEmail_When_LoginAsync_Then_StillInvokesPasswordHasherForTimingEqualization()
    {
        // Given
        var request = new LoginRequest("unknown@example.com", "any-password");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        try
        {
            await _sut.LoginAsync(request, CancellationToken.None);
        }
        catch (InvalidCredentialsException)
        {
            // Expected - the outcome itself is covered by a separate test.
        }

        // Then
        _passwordHasherMock.Verify(hasher => hasher.Hash(It.IsAny<string>()), Times.Once);
    }

    [Fact]
    public async Task Given_DeactivatedAccountWithCorrectPassword_When_LoginAsync_Then_ThrowsSameInvalidCredentialsExceptionAsWrongPassword()
    {
        // Given
        var storedUser = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null, isActive: false);
        var request = new LoginRequest(storedUser.Email, "correct-password");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.Password, storedUser.PasswordHash))
            .Returns(true);

        // When
        var act = () => _sut.LoginAsync(request, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
    }

    [Fact]
    public async Task Given_DeactivatedAccount_When_LoginAsync_Then_StillComputesRealPasswordHashInsteadOfSkippingIt()
    {
        // Given - a deactivated account must pay the exact same password-hashing cost as an active
        // one with a wrong password, so it introduces no third, faster-to-reject response shape
        // that would reveal "this email exists but is deactivated".
        var storedUser = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "stored-hash", Role.Medic, createdBy: null, isActive: false);
        var request = new LoginRequest(storedUser.Email, "any-password");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.Password, storedUser.PasswordHash))
            .Returns(false);

        // When
        try
        {
            await _sut.LoginAsync(request, CancellationToken.None);
        }
        catch (InvalidCredentialsException)
        {
            // Expected - the outcome itself is covered by a separate test.
        }

        // Then
        _passwordHasherMock.Verify(hasher => hasher.Matches(request.Password, storedUser.PasswordHash), Times.Once);
        _passwordHasherMock.Verify(hasher => hasher.Hash(It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task Given_PendingPasswordChangeAndWithinResetWindow_When_LoginAsync_Then_ReturnsIssuedAccessTokenFlaggedAsMustChangePassword()
    {
        // Given - the fixed temporary password, entered within the 3-minute reset window.
        var storedUser = UserPendingPasswordChange(passwordResetAt: UtcNow - TimeSpan.FromMinutes(2));
        var request = new LoginRequest(storedUser.Email, "a.123456");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.Password, storedUser.PasswordHash))
            .Returns(true);
        _tokenIssuerMock
            .Setup(issuer => issuer.Issue(storedUser))
            .Returns("issued-access-token");

        // When
        var response = await _sut.LoginAsync(request, CancellationToken.None);

        // Then
        Assert.Equal("issued-access-token", response.AccessToken);
        Assert.True(response.MustChangePassword);
    }

    [Fact]
    public async Task Given_PendingPasswordChangeAndExactlyAtResetWindowBoundary_When_LoginAsync_Then_ReturnsIssuedAccessToken()
    {
        // Given - "now - PasswordResetAt <= 3 minutes" is inclusive, so exactly 3 minutes must
        // still succeed.
        var storedUser = UserPendingPasswordChange(passwordResetAt: UtcNow - PasswordResetDefaults.LoginWindow);
        var request = new LoginRequest(storedUser.Email, "a.123456");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.Password, storedUser.PasswordHash))
            .Returns(true);
        _tokenIssuerMock
            .Setup(issuer => issuer.Issue(storedUser))
            .Returns("issued-access-token");

        // When
        var response = await _sut.LoginAsync(request, CancellationToken.None);

        // Then
        Assert.Equal("issued-access-token", response.AccessToken);
    }

    [Fact]
    public async Task Given_PendingPasswordChangeAndJustOutsideResetWindow_When_LoginAsync_Then_ThrowsInvalidCredentialsException()
    {
        // Given - one tick past the 3-minute boundary.
        var storedUser = UserPendingPasswordChange(passwordResetAt: UtcNow - PasswordResetDefaults.LoginWindow - TimeSpan.FromTicks(1));
        var request = new LoginRequest(storedUser.Email, "a.123456");

        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(storedUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.Password, storedUser.PasswordHash))
            .Returns(true);

        // When
        var act = () => _sut.LoginAsync(request, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
        _tokenIssuerMock.Verify(issuer => issuer.Issue(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task Given_PendingPasswordChangeWithExpiredWindowOrWrongPasswordEntirely_When_LoginAsync_Then_BothProduceTheIdenticalException()
    {
        // Given - the non-enumeration property this feature must preserve: a caller can't tell
        // "the temporary password was right but the window expired" apart from "that password was
        // simply wrong" - both must be the exact same exception type and message.
        var expiredWindowUser = UserPendingPasswordChange(
            passwordResetAt: UtcNow - PasswordResetDefaults.LoginWindow - TimeSpan.FromMinutes(1),
            email: "expired-window@example.com");
        var expiredWindowRequest = new LoginRequest(expiredWindowUser.Email, "a.123456");
        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(expiredWindowRequest.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(expiredWindowUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(expiredWindowRequest.Password, expiredWindowUser.PasswordHash))
            .Returns(true);

        var wrongPasswordUser = UserPendingPasswordChange(
            passwordResetAt: UtcNow - TimeSpan.FromMinutes(1),
            email: "wrong-password@example.com");
        var wrongPasswordRequest = new LoginRequest(wrongPasswordUser.Email, "wrong-password");
        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(wrongPasswordRequest.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(wrongPasswordUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(wrongPasswordRequest.Password, wrongPasswordUser.PasswordHash))
            .Returns(false);

        // When
        var expiredWindowException = await Assert.ThrowsAsync<InvalidCredentialsException>(
            () => _sut.LoginAsync(expiredWindowRequest, CancellationToken.None));
        var wrongPasswordException = await Assert.ThrowsAsync<InvalidCredentialsException>(
            () => _sut.LoginAsync(wrongPasswordRequest, CancellationToken.None));

        // Then
        Assert.Equal(wrongPasswordException.Message, expiredWindowException.Message);
        Assert.Equal(wrongPasswordException.GetType(), expiredWindowException.GetType());
    }
}
