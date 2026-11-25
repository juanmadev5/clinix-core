using ClinixCore.Application.PatientMedicalBackground;
using ClinixCore.Domain.PatientMedicalBackground;

namespace ClinixCore.Application.Tests.PatientMedicalBackground;

public sealed class CreatePatientMedicalBackgroundEntryRequestValidatorTests
{
    private readonly CreatePatientMedicalBackgroundEntryRequestValidator _sut = new();

    [Fact]
    public void Given_ValidRequest_When_Validate_Then_IsValid()
    {
        // Given
        var request = new CreatePatientMedicalBackgroundEntryRequest(PatientMedicalBackgroundEntryType.Allergy, "Penicillin allergy - anaphylaxis");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Given_EmptyOrWhitespaceOnlyDescription_When_Validate_Then_IsInvalid(string description)
    {
        // Given
        var request = new CreatePatientMedicalBackgroundEntryRequest(PatientMedicalBackgroundEntryType.History, description);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientMedicalBackgroundEntryRequest.Description));
    }

    [Fact]
    public void Given_DescriptionLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given - padded with whitespace so only the trimmed length, not the raw length, decides.
        var tooLongDescription = new string('A', CreatePatientMedicalBackgroundEntryRequestValidator.MaximumDescriptionLength + 1);
        var request = new CreatePatientMedicalBackgroundEntryRequest(PatientMedicalBackgroundEntryType.History, $"  {tooLongDescription}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientMedicalBackgroundEntryRequest.Description));
    }

    [Fact]
    public void Given_DescriptionAtMaximumLengthOnlyBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var descriptionAtLimit = new string('A', CreatePatientMedicalBackgroundEntryRequestValidator.MaximumDescriptionLength);
        var request = new CreatePatientMedicalBackgroundEntryRequest(PatientMedicalBackgroundEntryType.Allergy, $"  {descriptionAtLimit}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_UnrecognizedType_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = new CreatePatientMedicalBackgroundEntryRequest((PatientMedicalBackgroundEntryType)999, "Some description");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePatientMedicalBackgroundEntryRequest.Type));
    }
}
