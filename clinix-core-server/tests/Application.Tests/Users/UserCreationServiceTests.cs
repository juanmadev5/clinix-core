using ClinixCore.Application.Users;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Users;

public sealed class UserCreationServiceTests
{
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IPasswordHasher> _passwordHasherMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly UserCreationService _sut;

    public UserCreationServiceTests()
    {
        _sut = new UserCreationService(_userRepositoryMock.Object, _passwordHasherMock.Object, _auditLoggerMock.Object);
    }

    private static CreateUserRequest ValidRequestFor(Role requestedRole) =>
        new("New", "User", "new-user@example.com", "a-strong-password", requestedRole);

    [Theory]
    [InlineData(Role.Admin, Role.SysAdmin, false)]
    [InlineData(Role.Admin, Role.Admin, true)]
    [InlineData(Role.Admin, Role.Medic, true)]
    [InlineData(Role.Admin, Role.Special, false)]
    [InlineData(Role.Admin, Role.Reception, true)]
    [InlineData(Role.Admin, Role.Display, true)]
    [InlineData(Role.Special, Role.SysAdmin, false)]
    [InlineData(Role.Special, Role.Admin, false)]
    [InlineData(Role.Special, Role.Medic, false)]
    [InlineData(Role.Special, Role.Special, false)]
    [InlineData(Role.Special, Role.Reception, false)]
    [InlineData(Role.Special, Role.Display, false)]
    [InlineData(Role.Reception, Role.SysAdmin, false)]
    [InlineData(Role.Reception, Role.Admin, false)]
    [InlineData(Role.Reception, Role.Medic, false)]
    [InlineData(Role.Reception, Role.Special, false)]
    [InlineData(Role.Reception, Role.Reception, false)]
    [InlineData(Role.Reception, Role.Display, false)]
    [InlineData(Role.Display, Role.SysAdmin, false)]
    [InlineData(Role.Display, Role.Admin, false)]
    [InlineData(Role.Display, Role.Medic, false)]
    [InlineData(Role.Display, Role.Special, false)]
    [InlineData(Role.Display, Role.Reception, false)]
    [InlineData(Role.Display, Role.Display, false)]
    public async Task Given_ActingRoleWithStateIndependentRules_When_CreateUserAsync_Then_AllowsOnlyThePermittedRequestedRole(
        Role actingUserRole, Role requestedRole, bool expectedAllowed)
    {
        // Given
        var request = ValidRequestFor(requestedRole);
        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.CreateUserAsync(request, Guid.NewGuid(), actingUserRole, CancellationToken.None);

        // Then
        if (expectedAllowed)
        {
            var response = await act();
            Assert.Equal(requestedRole, response.Role);
        }
        else
        {
            await Assert.ThrowsAsync<UserCreationNotAllowedException>(act);
        }
    }

    [Theory]
    [InlineData(Role.Admin)]
    [InlineData(Role.Medic)]
    public async Task Given_FreshSystemWithNoNonSysAdminUser_When_SysAdminCreatesInitialAccount_Then_IsAllowed(Role requestedRole)
    {
        // Given
        var request = ValidRequestFor(requestedRole);
        _userRepositoryMock
            .Setup(repository => repository.ExistsAnyExceptRoleAsync(Role.SysAdmin, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var response = await _sut.CreateUserAsync(request, Guid.NewGuid(), Role.SysAdmin, CancellationToken.None);

        // Then
        Assert.Equal(requestedRole, response.Role);
    }

    [Theory]
    [InlineData(Role.Admin)]
    [InlineData(Role.Medic)]
    public async Task Given_InitialAccountAlreadyCreated_When_SysAdminCreatesAdminOrMedic_Then_ThrowsUserCreationNotAllowedException(
        Role requestedRole)
    {
        // Given
        var request = ValidRequestFor(requestedRole);
        _userRepositoryMock
            .Setup(repository => repository.ExistsAnyExceptRoleAsync(Role.SysAdmin, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // When
        var act = () => _sut.CreateUserAsync(request, Guid.NewGuid(), Role.SysAdmin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserCreationNotAllowedException>(act);
    }

    [Theory]
    [InlineData(Role.Special)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    [InlineData(Role.SysAdmin)]
    public async Task Given_SysAdminRequestsRoleOutsideAdminOrMedic_When_CreateUserAsync_Then_RejectsWithoutCheckingSystemState(
        Role requestedRole)
    {
        // Given
        var request = ValidRequestFor(requestedRole);

        // When
        var act = () => _sut.CreateUserAsync(request, Guid.NewGuid(), Role.SysAdmin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserCreationNotAllowedException>(act);
        _userRepositoryMock.Verify(
            repository => repository.ExistsAnyExceptRoleAsync(It.IsAny<Role>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_NoAdminAccountExists_When_MedicCreatesSpecial_Then_IsAllowed()
    {
        // Given
        var request = ValidRequestFor(Role.Special);
        _userRepositoryMock
            .Setup(repository => repository.ExistsByRoleAsync(Role.Admin, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var response = await _sut.CreateUserAsync(request, Guid.NewGuid(), Role.Medic, CancellationToken.None);

        // Then
        Assert.Equal(Role.Special, response.Role);
    }

    [Fact]
    public async Task Given_AdminAccountExists_When_MedicCreatesSpecial_Then_ThrowsUserCreationNotAllowedException()
    {
        // Given
        var request = ValidRequestFor(Role.Special);
        _userRepositoryMock
            .Setup(repository => repository.ExistsByRoleAsync(Role.Admin, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // When
        var act = () => _sut.CreateUserAsync(request, Guid.NewGuid(), Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserCreationNotAllowedException>(act);
    }

    [Theory]
    [InlineData(Role.Admin)]
    [InlineData(Role.Medic)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    [InlineData(Role.SysAdmin)]
    public async Task Given_RoleMedicRequestsAnythingOtherThanSpecial_When_CreateUserAsync_Then_ThrowsUserCreationNotAllowedException(
        Role requestedRole)
    {
        // Given
        var request = ValidRequestFor(requestedRole);

        // When
        var act = () => _sut.CreateUserAsync(request, Guid.NewGuid(), Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserCreationNotAllowedException>(act);
        _userRepositoryMock.Verify(
            repository => repository.ExistsByRoleAsync(Role.Admin, It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_PermittedCreationWithDuplicateEmail_When_CreateUserAsync_Then_ThrowsEmailAlreadyRegisteredException()
    {
        // Given
        var request = ValidRequestFor(Role.Medic);
        var existingUser = new User(Guid.NewGuid(), "Existing", "User", request.Email, "existing-hash", Role.Medic, createdBy: null);
        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(existingUser);

        // When
        var act = () => _sut.CreateUserAsync(request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<EmailAlreadyRegisteredException>(act);
        _userRepositoryMock.Verify(
            repository => repository.AddAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_DisallowedCombinationWithDuplicateEmail_When_CreateUserAsync_Then_RejectsOnPermissionWithoutCheckingEmail()
    {
        // Given - the acting role (reception) can never create accounts, regardless of email state.
        var request = ValidRequestFor(Role.Medic);

        // When
        var act = () => _sut.CreateUserAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<UserCreationNotAllowedException>(act);
        _userRepositoryMock.Verify(
            repository => repository.FindByEmailAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_PermittedCreationWithMixedCaseEmail_When_CreateUserAsync_Then_PersistsLowercasedEmailWithCreatedByAndHashedPassword()
    {
        // Given
        var request = new CreateUserRequest("New", "User", "New.User@Example.COM", "a-strong-password", Role.Medic);
        var actingUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync("new.user@example.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);
        _passwordHasherMock
            .Setup(hasher => hasher.Hash(request.Password))
            .Returns("hashed-password");

        User? persistedUser = null;
        _userRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()))
            .Callback<User, CancellationToken>((user, _) => persistedUser = user)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.CreateUserAsync(request, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.NotNull(persistedUser);
        Assert.Equal("new.user@example.com", persistedUser!.Email);
        Assert.Equal("hashed-password", persistedUser.PasswordHash);
        Assert.Equal(Role.Medic, persistedUser.Role);
        Assert.Equal(actingUserId, persistedUser.CreatedBy);
        Assert.Equal("new.user@example.com", response.Email);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.UserCreated
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == persistedUser.Id
                && auditEvent.TargetType == AuditTargetTypes.User)),
            Times.Once);
    }

    [Fact]
    public async Task Given_FirstNameAndLastNameWithSurroundingWhitespace_When_CreateUserAsync_Then_PersistsTrimmedValues()
    {
        // Given
        var request = new CreateUserRequest("  New  ", "  User  ", "new-user@example.com", "a-strong-password", Role.Medic);
        var actingUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByEmailAsync(request.Email, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        User? persistedUser = null;
        _userRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()))
            .Callback<User, CancellationToken>((user, _) => persistedUser = user)
            .Returns(Task.CompletedTask);

        // When
        var response = await _sut.CreateUserAsync(request, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.NotNull(persistedUser);
        Assert.Equal("New", persistedUser!.FirstName);
        Assert.Equal("User", persistedUser.LastName);
        Assert.Equal("New", response.FirstName);
        Assert.Equal("User", response.LastName);
    }
}
