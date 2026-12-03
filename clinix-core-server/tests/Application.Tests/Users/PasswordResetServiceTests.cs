using ClinixCore.Application.Users;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Users;

public sealed class PasswordResetServiceTests
{
    private const string CurrentPassword = "current-admin-password";

    private static readonly DateTimeOffset UtcNow = new(2026, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IPasswordHasher> _passwordHasherMock = new();
    private readonly Mock<IRefreshTokenStore> _refreshTokenStoreMock = new();
    private readonly Mock<TimeProvider> _timeProviderMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly PasswordResetService _sut;

    public PasswordResetServiceTests()
    {
        _timeProviderMock.Setup(provider => provider.GetUtcNow()).Returns(UtcNow);
        _sut = new PasswordResetService(_userRepositoryMock.Object, _passwordHasherMock.Object, _refreshTokenStoreMock.Object, _timeProviderMock.Object, _auditLoggerMock.Object);
    }

    private static User ExistingUser(Guid id, Role role, bool mustChangePassword = false) =>
        new(id, "Target", "User", "target@example.com", "hash", role, createdBy: Guid.NewGuid(), isActive: true, mustChangePassword);

    // Role.Admin/Role.Admin is deliberately not one of these rows - unlike every other permitted
    // pair, it additionally requires step-up re-authentication (a correct currentPassword), which
    // doesn't fit this matrix's simple "allowed or not" shape. Covered by its own dedicated tests
    // below, and exhaustively by UserActionTargetResolverTests.
    [Theory]
    [InlineData(Role.SysAdmin, Role.Admin, true)]
    [InlineData(Role.SysAdmin, Role.Medic, true)]
    [InlineData(Role.SysAdmin, Role.Special, false)]
    [InlineData(Role.Admin, Role.Medic, true)]
    [InlineData(Role.Admin, Role.Reception, true)]
    [InlineData(Role.Admin, Role.Display, true)]
    [InlineData(Role.Admin, Role.SysAdmin, false)]
    [InlineData(Role.Medic, Role.Special, true)]
    [InlineData(Role.Medic, Role.Admin, false)]
    [InlineData(Role.Reception, Role.Reception, false)]
    [InlineData(Role.Display, Role.Display, false)]
    [InlineData(Role.Special, Role.Special, false)]
    public async Task Given_ActingRoleAndTargetRole_When_ResetPasswordAsync_Then_AllowsOnlyTheRoleHierarchyPermittedPair(
        Role actingUserRole, Role targetRole, bool expectedAllowed)
    {
        // Given - the same UserRoleHierarchy pairs as account creation/deactivation, without
        // either use case's own one-time/mode gates.
        var targetUserId = Guid.NewGuid();
        var targetUser = ExistingUser(targetUserId, targetRole);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(targetUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Hash(PasswordResetDefaults.FixedResetPassword))
            .Returns("fixed-password-hash");

        // When
        var act = () => _sut.ResetPasswordAsync(targetUserId, Guid.NewGuid(), actingUserRole, null, CancellationToken.None);

        // Then
        if (expectedAllowed)
        {
            var response = await act();
            Assert.Equal(targetUserId, response.UserId);
        }
        else
        {
            await Assert.ThrowsAsync<UserPasswordResetNotAllowedException>(act);
        }
    }

    [Fact]
    public async Task Given_AdminActingOnAdminWithCorrectCurrentPassword_When_ResetPasswordAsync_Then_PersistsFixedPassword()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, Role.Admin));
        var actingUser = ExistingUser(actingUserId, Role.Admin);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(actingUser);
        _passwordHasherMock.Setup(hasher => hasher.Matches(CurrentPassword, actingUser.PasswordHash)).Returns(true);
        _passwordHasherMock.Setup(hasher => hasher.Hash(PasswordResetDefaults.FixedResetPassword)).Returns("fixed-password-hash");

        // When
        var response = await _sut.ResetPasswordAsync(targetUserId, actingUserId, Role.Admin, CurrentPassword, CancellationToken.None);

        // Then
        Assert.Equal(targetUserId, response.UserId);
    }

    [Fact]
    public async Task Given_AdminActingOnAdminWithMissingCurrentPassword_When_ResetPasswordAsync_Then_ThrowsInvalidCredentialsException()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, Role.Admin));

        // When
        var act = () => _sut.ResetPasswordAsync(targetUserId, Guid.NewGuid(), Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
    }

    [Fact]
    public async Task Given_AdminActingOnAdminWithWrongCurrentPassword_When_ResetPasswordAsync_Then_ThrowsInvalidCredentialsException()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, Role.Admin));
        var actingUser = ExistingUser(actingUserId, Role.Admin);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(actingUser);
        _passwordHasherMock.Setup(hasher => hasher.Matches("wrong-password", actingUser.PasswordHash)).Returns(false);

        // When
        var act = () => _sut.ResetPasswordAsync(targetUserId, actingUserId, Role.Admin, "wrong-password", CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
    }

    [Fact]
    public async Task Given_TargetIdEqualsActingUserId_When_ResetPasswordAsync_Then_ThrowsWithoutResolvingTarget()
    {
        // Given - self-reset is never allowed, mirroring self-deactivation/reactivation.
        var actingUserId = Guid.NewGuid();

        // When
        var act = () => _sut.ResetPasswordAsync(actingUserId, actingUserId, Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserPasswordResetNotAllowedException>(act);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_TargetDoesNotExist_When_ResetPasswordAsync_Then_ThrowsUserNotFoundException()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.ResetPasswordAsync(targetUserId, Guid.NewGuid(), Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserNotFoundException>(act);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_PermittedTarget_When_ResetPasswordAsync_Then_PersistsFixedPasswordAndFlagsMustChangePassword()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        var targetUser = ExistingUser(targetUserId, Role.Medic);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(targetUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Hash(PasswordResetDefaults.FixedResetPassword))
            .Returns("fixed-password-hash");

        User? updatedUser = null;
        _userRepositoryMock
            .Setup(repository => repository.UpdateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()))
            .Callback<User, CancellationToken>((user, _) => updatedUser = user)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.ResetPasswordAsync(targetUserId, actingUserId, Role.Admin, null, CancellationToken.None);

        // Then
        Assert.NotNull(updatedUser);
        Assert.Equal("fixed-password-hash", updatedUser!.PasswordHash);
        Assert.True(updatedUser.MustChangePassword);
        Assert.Equal(UtcNow, updatedUser.PasswordResetAt);
        Assert.Equal(UtcNow, response.PasswordResetAt);
        Assert.Equal(targetUserId, response.UserId);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.UserPasswordReset
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == targetUserId
                && auditEvent.TargetType == AuditTargetTypes.User)),
            Times.Once);
    }

    [Fact]
    public async Task Given_PermittedTarget_When_ResetPasswordAsync_Then_RevokesEveryRefreshTokenSessionForTheTargetUser()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        var targetUser = ExistingUser(targetUserId, Role.Medic);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(targetUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Hash(PasswordResetDefaults.FixedResetPassword))
            .Returns("fixed-password-hash");

        // When
        await _sut.ResetPasswordAsync(targetUserId, Guid.NewGuid(), Role.Admin, null, CancellationToken.None);

        // Then - any refresh token issued before the reset must stop working immediately.
        _refreshTokenStoreMock.Verify(store => store.RevokeAllAsync(targetUserId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Given_TargetAlreadyPendingPasswordChange_When_ResetPasswordAsync_Then_SucceedsAgainAsTheUnlockPath()
    {
        // Given - re-resetting an already-locked/pending account is the intended recovery path,
        // never a conflict - no separate unlock endpoint exists.
        var targetUserId = Guid.NewGuid();
        var targetUser = ExistingUser(targetUserId, Role.Medic, mustChangePassword: true);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(targetUser);
        _passwordHasherMock
            .Setup(hasher => hasher.Hash(PasswordResetDefaults.FixedResetPassword))
            .Returns("fixed-password-hash");

        // When
        var response = await _sut.ResetPasswordAsync(targetUserId, Guid.NewGuid(), Role.Admin, null, CancellationToken.None);

        // Then
        Assert.Equal(UtcNow, response.PasswordResetAt);
    }
}
