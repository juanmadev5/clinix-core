using ClinixCore.Application.ConsultationNotes;

namespace ClinixCore.Application.Tests.ConsultationNotes;

public sealed class CreateConsultationNoteRequestValidatorTests
{
    private readonly CreateConsultationNoteRequestValidator _sut = new();

    [Fact]
    public void Given_ValidRequest_When_Validate_Then_IsValid()
    {
        // Given
        var request = new CreateConsultationNoteRequest("Patient reports mild headache.", Guid.NewGuid());

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_NoAppointmentId_When_Validate_Then_IsValid()
    {
        // Given - AppointmentId is optional.
        var request = new CreateConsultationNoteRequest("Patient reports mild headache.", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Given_EmptyOrWhitespaceOnlyContent_When_Validate_Then_IsInvalid(string content)
    {
        // Given
        var request = new CreateConsultationNoteRequest(content, AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateConsultationNoteRequest.Content));
    }

    [Fact]
    public void Given_ContentLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given - padded with whitespace so only the trimmed length, not the raw length, decides.
        var tooLongContent = new string('A', CreateConsultationNoteRequestValidator.MaximumContentLength + 1);
        var request = new CreateConsultationNoteRequest($"  {tooLongContent}  ", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateConsultationNoteRequest.Content));
    }

    [Fact]
    public void Given_ContentAtMaximumLengthOnlyBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var contentAtLimit = new string('A', CreateConsultationNoteRequestValidator.MaximumContentLength);
        var request = new CreateConsultationNoteRequest($"  {contentAtLimit}  ", AppointmentId: null);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }
}
