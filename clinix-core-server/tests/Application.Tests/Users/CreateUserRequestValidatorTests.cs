using ClinixCore.Application.Users;
using ClinixCore.Domain;

namespace ClinixCore.Application.Tests.Users;

public sealed class CreateUserRequestValidatorTests
{
    private readonly CreateUserRequestValidator _sut = new();

    private static CreateUserRequest ValidRequest(
        string firstName = "New",
        string lastName = "User",
        string email = "new-user@example.com",
        string password = "a-strong-password",
        Role role = Role.Medic) =>
        new(firstName, lastName, email, password, role);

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
    public void Given_EmptyFirstName_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = ValidRequest(firstName: string.Empty);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateUserRequest.FirstName));
    }

    [Fact]
    public void Given_FirstNameLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given - padded with whitespace so only the trimmed length, not the raw length, decides.
        var tooLongName = new string('A', CreateUserRequestValidator.MaximumNameLength + 1);
        var request = ValidRequest(firstName: $"  {tooLongName}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateUserRequest.FirstName));
    }

    [Fact]
    public void Given_FirstNameAtMaximumLengthOnlyBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var nameAtLimit = new string('A', CreateUserRequestValidator.MaximumNameLength);
        var request = ValidRequest(firstName: $"  {nameAtLimit}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_EmptyLastName_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = ValidRequest(lastName: string.Empty);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateUserRequest.LastName));
    }

    [Fact]
    public void Given_LastNameLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given - padded with whitespace so only the trimmed length, not the raw length, decides.
        var tooLongName = new string('A', CreateUserRequestValidator.MaximumNameLength + 1);
        var request = ValidRequest(lastName: $"  {tooLongName}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateUserRequest.LastName));
    }

    [Fact]
    public void Given_LastNameAtMaximumLengthOnlyBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var nameAtLimit = new string('A', CreateUserRequestValidator.MaximumNameLength);
        var request = ValidRequest(lastName: $"  {nameAtLimit}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_EmptyEmail_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = ValidRequest(email: string.Empty);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateUserRequest.Email));
    }

    [Fact]
    public void Given_MalformedEmail_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = ValidRequest(email: "not-an-email");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateUserRequest.Email));
    }

    [Fact]
    public void Given_PasswordShorterThanMinimum_When_Validate_Then_IsInvalid()
    {
        // Given
        var tooShortPassword = new string('a', CreateUserRequestValidator.MinimumPasswordLength - 1);
        var request = ValidRequest(password: tooShortPassword);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateUserRequest.Password));
    }

    [Fact]
    public void Given_PasswordLongerThanMaximum_When_Validate_Then_IsInvalid()
    {
        // Given
        var tooLongPassword = new string('a', CreateUserRequestValidator.MaximumPasswordLength + 1);
        var request = ValidRequest(password: tooLongPassword);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateUserRequest.Password));
    }
}
