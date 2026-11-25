using ClinixCore.Application.PatientAttachments;

namespace ClinixCore.Application.Tests.PatientAttachments;

public sealed class UploadPatientAttachmentRequestValidatorTests
{
    private readonly UploadPatientAttachmentRequestValidator _sut = new();

    [Theory]
    [InlineData("image/jpeg")]
    [InlineData("image/png")]
    [InlineData("application/pdf")]
    public void Given_AllowedContentTypeAndSaneSize_When_Validate_Then_IsValid(string contentType)
    {
        // Given
        var request = new UploadPatientAttachmentRequest("lab-result.pdf", contentType, 1024);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("application/zip")]
    [InlineData("text/html")]
    [InlineData("application/x-msdownload")]
    public void Given_ContentTypeNotInTheAllowList_When_Validate_Then_IsInvalid(string contentType)
    {
        // Given
        var request = new UploadPatientAttachmentRequest("file.bin", contentType, 1024);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(UploadPatientAttachmentRequest.ContentType));
    }

    [Fact]
    public void Given_FileSizeOfZero_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = new UploadPatientAttachmentRequest("empty.pdf", "application/pdf", 0);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(UploadPatientAttachmentRequest.FileSizeBytes));
    }

    [Fact]
    public void Given_FileSizeAboveTheMaximum_When_Validate_Then_IsInvalid()
    {
        // Given
        var request = new UploadPatientAttachmentRequest(
            "large.pdf",
            "application/pdf",
            UploadPatientAttachmentRequestValidator.MaximumFileSizeBytes + 1);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(UploadPatientAttachmentRequest.FileSizeBytes));
    }

    [Fact]
    public void Given_FileSizeAtTheMaximum_When_Validate_Then_IsValid()
    {
        // Given
        var request = new UploadPatientAttachmentRequest(
            "at-limit.pdf",
            "application/pdf",
            UploadPatientAttachmentRequestValidator.MaximumFileSizeBytes);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Given_EmptyOrWhitespaceOnlyFileName_When_Validate_Then_IsInvalid(string fileName)
    {
        // Given
        var request = new UploadPatientAttachmentRequest(fileName, "application/pdf", 1024);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(UploadPatientAttachmentRequest.FileName));
    }

    [Fact]
    public void Given_FileNameLongerThanMaximum_When_Validate_Then_IsInvalid()
    {
        // Given
        var tooLongFileName = new string('a', UploadPatientAttachmentRequestValidator.MaximumFileNameLength + 1);
        var request = new UploadPatientAttachmentRequest(tooLongFileName, "application/pdf", 1024);

        // When
        var result = _sut.Validate(request);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(UploadPatientAttachmentRequest.FileName));
    }
}
