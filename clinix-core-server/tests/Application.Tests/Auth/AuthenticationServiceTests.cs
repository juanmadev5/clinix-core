using ClinixCore.Application.Auth;
using ClinixCore.Domain;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Auth;

public sealed class AuthenticationServiceTests
{
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IPasswordHasher> _passwordHasherMock = new();
    private readonly Mock<ITokenIssuer> _tokenIssuerMock = new();
    private readonly AuthenticationService _sut;

    public AuthenticationServiceTests()
    {
        _sut = new AuthenticationService(_userRepositoryMock.Object, _passwordHasherMock.Object, _tokenIssuerMock.Object);
    }

    [Fact]
    public async Task Given_ValidCredentials_When_LoginAsync_Then_ReturnsIssuedAccessToken()
    {
        // Given
        var storedUser = new User(Guid.NewGuid(), "medic@example.com", "stored-hash", Role.Medic, createdBy: null);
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
    }

    [Fact]
    public async Task Given_WrongPassword_When_LoginAsync_Then_ThrowsInvalidCredentialsException()
    {
        // Given
        var storedUser = new User(Guid.NewGuid(), "medic@example.com", "stored-hash", Role.Medic, createdBy: null);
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
}
