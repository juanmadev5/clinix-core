using ClinixCore.Application.Users;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Users;

public sealed class UserDeactivationServiceTests
{
    private const string CurrentPassword = "current-admin-password";

    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IPasswordHasher> _passwordHasherMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly UserDeactivationService _sut;

    public UserDeactivationServiceTests()
    {
        _sut = new UserDeactivationService(_userRepositoryMock.Object, _passwordHasherMock.Object, _auditLoggerMock.Object);
    }

    private static User ExistingUser(Guid id, Role role, bool isActive = true) =>
        new(id, "Target", "User", "target@example.com", "hash", role, createdBy: Guid.NewGuid(), isActive);

    // Role.Admin/Role.Admin is deliberately not one of these rows - unlike every other permitted
    // pair, it additionally requires step-up re-authentication (a correct currentPassword), which
    // doesn't fit this matrix's simple "allowed or not" shape. Covered by its own dedicated tests
    // below, and exhaustively by UserActionTargetResolverTests.
    [Theory]
    [InlineData(Role.SysAdmin, Role.Admin, true)]
    [InlineData(Role.SysAdmin, Role.Medic, true)]
    [InlineData(Role.SysAdmin, Role.SysAdmin, false)]
    [InlineData(Role.SysAdmin, Role.Special, false)]
    [InlineData(Role.SysAdmin, Role.Reception, false)]
    [InlineData(Role.SysAdmin, Role.Display, false)]
    [InlineData(Role.Admin, Role.Medic, true)]
    [InlineData(Role.Admin, Role.Reception, true)]
    [InlineData(Role.Admin, Role.Display, true)]
    [InlineData(Role.Admin, Role.SysAdmin, false)]
    [InlineData(Role.Admin, Role.Special, false)]
    [InlineData(Role.Medic, Role.Special, true)]
    [InlineData(Role.Medic, Role.Admin, false)]
    [InlineData(Role.Medic, Role.Medic, false)]
    [InlineData(Role.Medic, Role.SysAdmin, false)]
    [InlineData(Role.Medic, Role.Reception, false)]
    [InlineData(Role.Medic, Role.Display, false)]
    [InlineData(Role.Special, Role.Special, false)]
    [InlineData(Role.Reception, Role.Reception, false)]
    [InlineData(Role.Display, Role.Display, false)]
    public async Task Given_ActingRoleAndTargetRole_When_DeactivateUserAsync_Then_AllowsOnlyTheRoleHierarchyPermittedPair(
        Role actingUserRole, Role targetRole, bool expectedAllowed)
    {
        // Given - no "no admin exists anywhere"/one-time gate applies here, unlike account
        // creation: this is the hierarchy check alone, exercised against an account that already
        // exists.
        var targetUserId = Guid.NewGuid();
        var targetUser = ExistingUser(targetUserId, targetRole);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(targetUser);

        // When
        var act = () => _sut.DeactivateUserAsync(targetUserId, Guid.NewGuid(), actingUserRole, null, CancellationToken.None);

        // Then
        if (expectedAllowed)
        {
            var response = await act();
            Assert.False(response.IsActive);
        }
        else
        {
            await Assert.ThrowsAsync<UserStatusChangeNotAllowedException>(act);
        }
    }

    [Fact]
    public async Task Given_AdminActingOnAdminWithCorrectCurrentPassword_When_DeactivateUserAsync_Then_PersistsDeactivation()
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

        // When
        var response = await _sut.DeactivateUserAsync(targetUserId, actingUserId, Role.Admin, CurrentPassword, CancellationToken.None);

        // Then
        Assert.False(response.IsActive);
    }

    [Fact]
    public async Task Given_AdminActingOnAdminWithMissingCurrentPassword_When_DeactivateUserAsync_Then_ThrowsInvalidCredentialsException()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, Role.Admin));

        // When
        var act = () => _sut.DeactivateUserAsync(targetUserId, Guid.NewGuid(), Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
    }

    [Fact]
    public async Task Given_AdminActingOnAdminWithWrongCurrentPassword_When_DeactivateUserAsync_Then_ThrowsInvalidCredentialsException()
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
        var act = () => _sut.DeactivateUserAsync(targetUserId, actingUserId, Role.Admin, "wrong-password", CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
    }

    [Fact]
    public async Task Given_TargetIdEqualsActingUserId_When_DeactivateUserAsync_Then_ThrowsWithoutResolvingTarget()
    {
        // Given - self-deactivation is never allowed, so an acting user can never lock themselves
        // out with no one else able to reverse the mistake.
        var actingUserId = Guid.NewGuid();

        // When
        var act = () => _sut.DeactivateUserAsync(actingUserId, actingUserId, Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserStatusChangeNotAllowedException>(act);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_TargetIdEqualsActingUserId_When_ReactivateUserAsync_Then_ThrowsWithoutResolvingTarget()
    {
        // Given
        var actingUserId = Guid.NewGuid();

        // When
        var act = () => _sut.ReactivateUserAsync(actingUserId, actingUserId, Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserStatusChangeNotAllowedException>(act);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_TargetDoesNotExist_When_DeactivateUserAsync_Then_ThrowsUserNotFoundException()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.DeactivateUserAsync(targetUserId, Guid.NewGuid(), Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserNotFoundException>(act);
    }

    [Fact]
    public async Task Given_TargetAlreadyDeactivated_When_DeactivateUserAsync_Then_ThrowsUserAlreadyDeactivatedException()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, Role.Medic, isActive: false));

        // When
        var act = () => _sut.DeactivateUserAsync(targetUserId, Guid.NewGuid(), Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserAlreadyDeactivatedException>(act);
        _userRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_TargetAlreadyActive_When_ReactivateUserAsync_Then_ThrowsUserAlreadyActiveException()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, Role.Medic, isActive: true));

        // When
        var act = () => _sut.ReactivateUserAsync(targetUserId, Guid.NewGuid(), Role.Admin, null, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserAlreadyActiveException>(act);
        _userRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_PermittedActiveTarget_When_DeactivateUserAsync_Then_PersistsDeactivationAndReturnsUpdatedStatus()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        var targetUser = ExistingUser(targetUserId, Role.Medic, isActive: true);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(targetUser);

        User? updatedUser = null;
        _userRepositoryMock
            .Setup(repository => repository.UpdateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()))
            .Callback<User, CancellationToken>((user, _) => updatedUser = user)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.DeactivateUserAsync(targetUserId, actingUserId, Role.Admin, null, CancellationToken.None);

        // Then
        Assert.NotNull(updatedUser);
        Assert.False(updatedUser!.IsActive);
        Assert.False(response.IsActive);
        Assert.Equal(targetUserId, response.UserId);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.UserDeactivated
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == targetUserId
                && auditEvent.TargetType == AuditTargetTypes.User)),
            Times.Once);
    }

    [Fact]
    public async Task Given_PermittedInactiveTarget_When_ReactivateUserAsync_Then_PersistsReactivationAndReturnsUpdatedStatus()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        var targetUser = ExistingUser(targetUserId, Role.Medic, isActive: false);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(targetUser);

        User? updatedUser = null;
        _userRepositoryMock
            .Setup(repository => repository.UpdateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()))
            .Callback<User, CancellationToken>((user, _) => updatedUser = user)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.ReactivateUserAsync(targetUserId, actingUserId, Role.Admin, null, CancellationToken.None);

        // Then
        Assert.NotNull(updatedUser);
        Assert.True(updatedUser!.IsActive);
        Assert.True(response.IsActive);
        Assert.Equal(targetUserId, response.UserId);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.UserReactivated
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == targetUserId
                && auditEvent.TargetType == AuditTargetTypes.User)),
            Times.Once);
    }
}
