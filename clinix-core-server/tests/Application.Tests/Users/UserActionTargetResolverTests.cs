using ClinixCore.Application.Users;
using ClinixCore.Domain;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Users;

/// <summary>
/// Exercises <see cref="UserActionTargetResolver"/> directly - the shared resolution logic behind
/// deactivation/reactivation and password reset - decoupled from either concrete consumer's own
/// permission-denied exception type.
/// </summary>
public sealed class UserActionTargetResolverTests
{
    private const string CorrectCurrentPassword = "correct-current-password";
    private const string WrongCurrentPassword = "wrong-current-password";

    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IPasswordHasher> _passwordHasherMock = new();

    private static User ExistingUser(Guid id, Role role) =>
        new(id, "Some", "User", "user@example.com", "hash", role, createdBy: Guid.NewGuid());

    private Task<User> ResolveAsync(Guid targetUserId, Guid actingUserId, Role actingUserRole, string? currentPassword) =>
        UserActionTargetResolver.ResolvePermittedTargetAsync(
            _userRepositoryMock.Object,
            _passwordHasherMock.Object,
            targetUserId,
            actingUserId,
            actingUserRole,
            currentPassword,
            static () => new InvalidOperationException("permission denied"),
            CancellationToken.None);

    [Fact]
    public async Task Given_AdminActingOnAdminWithCorrectCurrentPassword_When_Resolving_Then_ReturnsTarget()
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
        _passwordHasherMock.Setup(hasher => hasher.Matches(CorrectCurrentPassword, actingUser.PasswordHash)).Returns(true);

        // When
        var resolved = await ResolveAsync(targetUserId, actingUserId, Role.Admin, CorrectCurrentPassword);

        // Then
        Assert.Equal(targetUserId, resolved.Id);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public async Task Given_AdminActingOnAdminWithMissingCurrentPassword_When_Resolving_Then_ThrowsInvalidCredentialsExceptionWithoutLookingUpActingUser(
        string? missingCurrentPassword)
    {
        // Given - missing and wrong are treated identically, so this never even needs the acting
        // user's own row.
        var targetUserId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, Role.Admin));

        // When
        var act = () => ResolveAsync(targetUserId, actingUserId, Role.Admin, missingCurrentPassword);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AdminActingOnAdminWithWrongCurrentPassword_When_Resolving_Then_ThrowsInvalidCredentialsException()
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
        _passwordHasherMock.Setup(hasher => hasher.Matches(WrongCurrentPassword, actingUser.PasswordHash)).Returns(false);

        // When
        var act = () => ResolveAsync(targetUserId, actingUserId, Role.Admin, WrongCurrentPassword);

        // Then
        await Assert.ThrowsAsync<InvalidCredentialsException>(act);
    }

    [Theory]
    [InlineData(Role.SysAdmin, Role.Admin)]
    [InlineData(Role.SysAdmin, Role.Medic)]
    [InlineData(Role.Admin, Role.Medic)]
    [InlineData(Role.Admin, Role.Reception)]
    [InlineData(Role.Admin, Role.Display)]
    [InlineData(Role.Medic, Role.Special)]
    public async Task Given_PermittedPairOtherThanAdminOnAdmin_When_Resolving_Then_SucceedsWithoutRequiringCurrentPassword(
        Role actingUserRole, Role targetUserRole)
    {
        // Given - every other permitted pair keeps today's zero-extra-friction behavior: no
        // currentPassword is supplied, and the acting user's own account is never even looked up.
        var targetUserId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, targetUserRole));

        // When
        var resolved = await ResolveAsync(targetUserId, actingUserId, actingUserRole, currentPassword: null);

        // Then
        Assert.Equal(targetUserId, resolved.Id);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>()), Times.Never);
        _passwordHasherMock.Verify(hasher => hasher.Matches(It.IsAny<string>(), It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task Given_TargetIdEqualsActingUserId_When_Resolving_Then_ThrowsPermissionDeniedWithoutResolvingTarget()
    {
        // Given
        var actingUserId = Guid.NewGuid();

        // When
        var act = () => ResolveAsync(actingUserId, actingUserId, Role.Admin, null);

        // Then
        await Assert.ThrowsAsync<InvalidOperationException>(act);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_TargetDoesNotExist_When_Resolving_Then_ThrowsUserNotFoundException()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => ResolveAsync(targetUserId, Guid.NewGuid(), Role.Admin, null);

        // Then
        await Assert.ThrowsAsync<UserNotFoundException>(act);
    }

    [Fact]
    public async Task Given_TargetExistsButHierarchyDisallows_When_Resolving_Then_ThrowsPermissionDenied()
    {
        // Given
        var targetUserId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(targetUserId, Role.Special));

        // When
        var act = () => ResolveAsync(targetUserId, Guid.NewGuid(), Role.Admin, null);

        // Then
        await Assert.ThrowsAsync<InvalidOperationException>(act);
    }
}
