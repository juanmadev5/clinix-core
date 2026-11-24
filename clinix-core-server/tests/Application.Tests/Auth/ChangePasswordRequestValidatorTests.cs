using ClinixCore.Application.Auth;
using ClinixCore.Application.Users;

namespace ClinixCore.Application.Tests.Auth;

public sealed class ChangePasswordRequestValidatorTests
{
    private readonly ChangePasswordRequestValidator _sut = new();

    private static ChangePasswordRequest ValidRequest(
        string currentPassword = "current-password",
        string newPassword = "a-new-strong-password") =>
        new(currentPassword, newPassword);

    [Fact]
    public void Given_ValidRequest_When_Validate_Then_IsValid()
    {
        // Given
        var request = ValidRequest();

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_EmptyCurrentPassword_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = ValidRequest(currentPassword: string.Empty);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(ChangePasswordRequest.CurrentPassword));
    }

    [Fact]
    public void Given_NewPasswordShorterThanMinimum_When_Validate_Then_IsInvalid()
    {
        // Given
        var tooShortPassword = new string('a', CreateUserRequestValidator.MinimumPasswordLength - 1);
        var request = ValidRequest(newPassword: tooShortPassword);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(ChangePasswordRequest.NewPassword));
    }

    [Fact]
    public void Given_NewPasswordLongerThanMaximum_When_Validate_Then_IsInvalid()
    {
        // Given
        var tooLongPassword = new string('a', CreateUserRequestValidator.MaximumPasswordLength + 1);
        var request = ValidRequest(newPassword: tooLongPassword);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(ChangePasswordRequest.NewPassword));
    }

    [Fact]
    public void Given_NewPasswordEqualsCurrentPassword_When_Validate_Then_IsInvalid()
    {
        // Given - prevents "changing" to the same (possibly still-temporary) value and silently
        // staying stuck.
        var request = ValidRequest(currentPassword: "same-password", newPassword: "same-password");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(ChangePasswordRequest.NewPassword));
    }
}
