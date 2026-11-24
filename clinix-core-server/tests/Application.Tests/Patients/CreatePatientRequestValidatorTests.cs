using ClinixCore.Application.Patients;

namespace ClinixCore.Application.Tests.Patients;

public sealed class CreatePatientRequestValidatorTests
{
    private readonly CreatePatientRequestValidator _sut = new();

    private static CreatePatientRequest ValidRequest(
        string fullName = "Ana García",
        string documentId = "12345678",
        DateOnly? dateOfBirth = null,
        string? phone = "+54 11 1234-5678") =>
        new(fullName, documentId, dateOfBirth ?? DateOnly.FromDateTime(DateTime.UtcNow.AddYears(-30)), phone);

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
    public void Given_EmptyFullName_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = ValidRequest(fullName: string.Empty);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientRequest.FullName));
    }

    [Fact]
    public void Given_FullNameLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given - padded with whitespace so only the trimmed length, not the raw length, decides.
        var tooLongName = new string('A', CreatePatientRequestValidator.MaximumFullNameLength + 1);
        var request = ValidRequest(fullName: $"  {tooLongName}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientRequest.FullName));
    }

    [Fact]
    public void Given_FullNameAtMaximumLengthOnlyBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var nameAtLimit = new string('A', CreatePatientRequestValidator.MaximumFullNameLength);
        var request = ValidRequest(fullName: $"  {nameAtLimit}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_EmptyDocumentId_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = ValidRequest(documentId: string.Empty);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientRequest.DocumentId));
    }

    [Fact]
    public void Given_DocumentIdLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given - padded with whitespace so only the trimmed length, not the raw length, decides.
        var tooLongDocumentId = new string('1', CreatePatientRequestValidator.MaximumDocumentIdLength + 1);
        var request = ValidRequest(documentId: $"  {tooLongDocumentId}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientRequest.DocumentId));
    }

    [Fact]
    public void Given_DocumentIdAtMaximumLengthOnlyBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var documentIdAtLimit = new string('1', CreatePatientRequestValidator.MaximumDocumentIdLength);
        var request = ValidRequest(documentId: $"  {documentIdAtLimit}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_NullDateOfBirth_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = new CreatePatientRequest("Ana García", "12345678", null, Phone: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientRequest.DateOfBirth));
    }

    [Fact]
    public void Given_DateOfBirthInTheFuture_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = ValidRequest(dateOfBirth: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1)));

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientRequest.DateOfBirth));
    }

    [Fact]
    public void Given_DateOfBirthIsToday_When_Validate_Then_IsValid()
    {
        // Given - a sanity check against a future date, not an overly strict "strictly in the
        // past" rule: a patient born today is a legitimate case.
        var request = ValidRequest(dateOfBirth: DateOnly.FromDateTime(DateTime.UtcNow));

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_NullPhone_When_Validate_Then_IsValid()
    {
        // Given - phone is optional.
        var request = ValidRequest(phone: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("123")]
    [InlineData("not-a-phone-number")]
    [InlineData("12345678901234567890123")]
    public void Given_PhoneInUnrecognizedFormat_When_Validate_Then_IsInvalid(string phone)
    {
        // Given
        var request = ValidRequest(phone: phone);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientRequest.Phone));
    }

    [Theory]
    [InlineData("+54 11 1234-5678")]
    [InlineData("1234567")]
    [InlineData("(011) 1234-5678")]
    public void Given_PhoneInRecognizedFormat_When_Validate_Then_IsValid(string phone)
    {
        // Given
        var request = ValidRequest(phone: phone);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }
}
