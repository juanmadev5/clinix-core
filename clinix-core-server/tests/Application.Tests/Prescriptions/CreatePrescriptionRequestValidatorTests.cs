using ClinixCore.Application.Prescriptions;

namespace ClinixCore.Application.Tests.Prescriptions;

public sealed class CreatePrescriptionRequestValidatorTests
{
    private readonly CreatePrescriptionRequestValidator _sut = new();

    [Fact]
    public void Given_ValidRequest_When_Validate_Then_IsValid()
    {
        // Given
        var request = new CreatePrescriptionRequest("Amoxicillin", "500mg every 8 hours", "7 days", Guid.NewGuid());

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_NoAppointmentId_When_Validate_Then_IsValid()
    {
        // Given - AppointmentId is optional.
        var request = new CreatePrescriptionRequest("Amoxicillin", "500mg every 8 hours", "7 days", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Given_EmptyOrWhitespaceOnlyMedication_When_Validate_Then_IsInvalid(string medication)
    {
        // Given
        var request = new CreatePrescriptionRequest(medication, "500mg every 8 hours", "7 days", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePrescriptionRequest.Medication));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Given_EmptyOrWhitespaceOnlyDosage_When_Validate_Then_IsInvalid(string dosage)
    {
        // Given
        var request = new CreatePrescriptionRequest("Amoxicillin", dosage, "7 days", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePrescriptionRequest.Dosage));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Given_EmptyOrWhitespaceOnlyDurationDescription_When_Validate_Then_IsInvalid(string durationDescription)
    {
        // Given
        var request = new CreatePrescriptionRequest("Amoxicillin", "500mg every 8 hours", durationDescription, AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePrescriptionRequest.DurationDescription));
    }

    [Fact]
    public void Given_MedicationLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given - padded with whitespace so only the trimmed length, not the raw length, decides.
        var tooLongMedication = new string('A', CreatePrescriptionRequestValidator.MaximumFieldLength + 1);
        var request = new CreatePrescriptionRequest($"  {tooLongMedication}  ", "500mg every 8 hours", "7 days", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePrescriptionRequest.Medication));
    }

    [Fact]
    public void Given_DosageLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given
        var tooLongDosage = new string('A', CreatePrescriptionRequestValidator.MaximumFieldLength + 1);
        var request = new CreatePrescriptionRequest("Amoxicillin", $"  {tooLongDosage}  ", "7 days", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePrescriptionRequest.Dosage));
    }

    [Fact]
    public void Given_DurationDescriptionLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given
        var tooLongDurationDescription = new string('A', CreatePrescriptionRequestValidator.MaximumFieldLength + 1);
        var request = new CreatePrescriptionRequest("Amoxicillin", "500mg every 8 hours", $"  {tooLongDurationDescription}  ", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreatePrescriptionRequest.DurationDescription));
    }

    [Fact]
    public void Given_AllFieldsAtMaximumLengthOnlyBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var fieldAtLimit = new string('A', CreatePrescriptionRequestValidator.MaximumFieldLength);
        var request = new CreatePrescriptionRequest($"  {fieldAtLimit}  ", $"  {fieldAtLimit}  ", $"  {fieldAtLimit}  ", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }
}
