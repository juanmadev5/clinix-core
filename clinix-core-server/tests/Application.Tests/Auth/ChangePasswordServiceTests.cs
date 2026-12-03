using ClinixCore.Application.Auth;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Auth;

public sealed class ChangePasswordServiceTests
{
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IPasswordHasher> _passwordHasherMock = new();
    private readonly Mock<IRefreshTokenStore> _refreshTokenStoreMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly ChangePasswordService _sut;

    public ChangePasswordServiceTests()
    {
        _sut = new ChangePasswordService(_userRepositoryMock.Object, _passwordHasherMock.Object, _refreshTokenStoreMock.Object, _auditLoggerMock.Object);
    }

    private static User ExistingUser(Guid id, bool mustChangePassword = false) =>
        new(id, "Acting", "User", "acting@example.com", "stored-hash", Role.Medic, createdBy: null, isActive: true, mustChangePassword);

    [Fact]
    public async Task Given_WrongCurrentPassword_When_ChangePasswordAsync_Then_ThrowsInvalidCredentialsExceptionWithoutPersisting()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        var actingUser = ExistingUser(actingUserId);
        var request = new ChangePasswordRequest("wrong-current-password", "a-new-strong-password");
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(actingUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.CurrentPassword, actingUser.PasswordHash))
            .Returns(false);

        // When
        var act = () => _sut.ChangePasswordAsync(actingUserId, request, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
        _userRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_ActingUserDoesNotResolve_When_ChangePasswordAsync_Then_ThrowsUserNotFoundException()
    {
        // Given - defensive: a valid JWT's subject should always resolve, kept as a boundary
        // check rather than an assumption.
        var actingUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.ChangePasswordAsync(actingUserId, new ChangePasswordRequest("current", "a-new-strong-password"), CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserNotFoundException>(act);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_CorrectCurrentPassword_When_ChangePasswordAsync_Then_PersistsNewHashAndClearsPendingChangeState()
    {
        // Given - works identically whether the current password is the fixed temporary one from
        // a reset or a real one; this isn't reset-specific logic.
        var actingUserId = Guid.NewGuid();
        var actingUser = ExistingUser(actingUserId, mustChangePassword: true);
        var request = new ChangePasswordRequest("a.123456", "a-new-strong-password");
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(actingUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.CurrentPassword, actingUser.PasswordHash))
            .Returns(true);
        _passwordHasherMock
            .Setup(hasher => hasher.Hash(request.NewPassword))
            .Returns("new-password-hash");

        User? updatedUser = null;
        _userRepositoryMock
            .Setup(repository => repository.UpdateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()))
            .Callback<User, CancellationToken>((user, _) => updatedUser = user)
            .Returns(Task.CompletedTask);

        // When
        await _sut.ChangePasswordAsync(actingUserId, request, CancellationToken.None);

        // Then
        Assert.NotNull(updatedUser);
        Assert.Equal("new-password-hash", updatedUser!.PasswordHash);
        Assert.False(updatedUser.MustChangePassword);
        Assert.Null(updatedUser.PasswordResetAt);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.UserPasswordChanged
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == actingUser.Role
                && auditEvent.TargetId == actingUserId
                && auditEvent.TargetType == AuditTargetTypes.User)),
            Times.Once);
    }

    [Fact]
    public async Task Given_CorrectCurrentPassword_When_ChangePasswordAsync_Then_RevokesEveryRefreshTokenSessionForTheActingUser()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        var actingUser = ExistingUser(actingUserId);
        var request = new ChangePasswordRequest("current-password", "a-new-strong-password");
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(actingUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Matches(request.CurrentPassword, actingUser.PasswordHash))
            .Returns(true);
        _passwordHasherMock
            .Setup(hasher => hasher.Hash(request.NewPassword))
            .Returns("new-password-hash");

        // When
        await _sut.ChangePasswordAsync(actingUserId, request, CancellationToken.None);

        // Then - any refresh token issued before the change must stop working immediately.
        _refreshTokenStoreMock.Verify(store => store.RevokeAllAsync(actingUserId, It.IsAny<CancellationToken>()), Times.Once);
    }
}
