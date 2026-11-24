using ClinixCore.Application.Auth;
using ClinixCore.Domain;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Auth;

public sealed class RequestAccountStatusGuardTests
{
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly RequestAccountStatusGuard _sut;

    public RequestAccountStatusGuardTests()
    {
        _sut = new RequestAccountStatusGuard(_userRepositoryMock.Object);
    }

    private static User ExistingUser(Guid id, bool isActive = true, bool mustChangePassword = false) =>
        new(id, "Acting", "User", "acting@example.com", "hash", Role.Medic, createdBy: null, isActive, mustChangePassword);

    [Fact]
    public async Task Given_DeactivatedAccount_When_EnsureRequestIsAllowedAsync_Then_ThrowsAccountDeactivatedException()
    {
        // Given - closes the stale-token gap: an already-issued JWT must stop working the moment
        // its account is deactivated, for any endpoint, not just login.
        var userId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(userId, isActive: false));

        // When
        var act = () => _sut.EnsureRequestIsAllowedAsync(userId, isExemptFromPasswordChangeGate: true, CancellationToken.None);

        // Then - exempt from the password-change gate specifically, but IsActive still blocks
        // everything, including the one endpoint that gate itself exempts.
        await Assert.ThrowsAsync<AccountDeactivatedException>(act);
    }

    [Fact]
    public async Task Given_UserDoesNotResolve_When_EnsureRequestIsAllowedAsync_Then_ThrowsAccountDeactivatedExceptionAsSafeDefault()
    {
        // Given - never expected in practice (accounts are never hard-deleted), but a safe-closed
        // fallback if a token's subject somehow didn't resolve.
        var userId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.EnsureRequestIsAllowedAsync(userId, isExemptFromPasswordChangeGate: false, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AccountDeactivatedException>(act);
    }

    [Fact]
    public async Task Given_PendingPasswordChangeOnNonExemptEndpoint_When_EnsureRequestIsAllowedAsync_Then_ThrowsPasswordChangeRequiredException()
    {
        // Given
        var userId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(userId, mustChangePassword: true));

        // When
        var act = () => _sut.EnsureRequestIsAllowedAsync(userId, isExemptFromPasswordChangeGate: false, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PasswordChangeRequiredException>(act);
    }

    [Fact]
    public async Task Given_PendingPasswordChangeOnTheExemptChangePasswordEndpoint_When_EnsureRequestIsAllowedAsync_Then_DoesNotThrow()
    {
        // Given - the one endpoint that must stay reachable while a change is pending, since it's
        // the only way out of that state.
        var userId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(userId, mustChangePassword: true));

        // When
        var act = () => _sut.EnsureRequestIsAllowedAsync(userId, isExemptFromPasswordChangeGate: true, CancellationToken.None);

        // Then
        await act();
    }

    [Fact]
    public async Task Given_ActiveAccountWithNoPendingPasswordChange_When_EnsureRequestIsAllowedAsync_Then_DoesNotThrow()
    {
        // Given
        var userId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingUser(userId));

        // When
        var act = () => _sut.EnsureRequestIsAllowedAsync(userId, isExemptFromPasswordChangeGate: false, CancellationToken.None);

        // Then
        await act();
    }
}
