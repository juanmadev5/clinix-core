using ClinixCore.Application.Patients;

namespace ClinixCore.Application.Tests.Patients;

public sealed class PatientLookupRequestValidatorTests
{
    private readonly PatientLookupRequestValidator _sut = new();

    [Fact]
    public void Given_NonEmptyDocumentIdWithinMaximumLength_When_Validate_Then_IsValid()
    {
        // Given
        var request = new PatientLookupRequest("AB-12345");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Given_MissingOrBlankDocumentId_When_Validate_Then_IsInvalid(string? documentId)
    {
        // Given
        var request = new PatientLookupRequest(documentId);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(PatientLookupRequest.DocumentId));
    }

    [Fact]
    public void Given_DocumentIdLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = new PatientLookupRequest(new string('A', CreatePatientRequestValidator.MaximumDocumentIdLength + 1));

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(PatientLookupRequest.DocumentId));
    }

    [Fact]
    public void Given_DocumentIdOnlyOverMaximumLengthBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var request = new PatientLookupRequest($"  {new string('A', CreatePatientRequestValidator.MaximumDocumentIdLength)}  ");

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }
}
