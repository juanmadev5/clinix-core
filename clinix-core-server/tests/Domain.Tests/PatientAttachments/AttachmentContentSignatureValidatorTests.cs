using System.Text;
using ClinixCore.Domain.PatientAttachments;

namespace ClinixCore.Domain.Tests.PatientAttachments;

public sealed class AttachmentContentSignatureValidatorTests
{
    [Theory]
    [InlineData("application/pdf", new byte[] { 0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34 })]
    [InlineData("image/png", new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A })]
    [InlineData("image/jpeg", new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46 })]
    public void Given_HeaderMatchesTheDeclaredContentTypesSignature_When_Matches_Then_ReturnsTrue(string contentType, byte[] header)
    {
        // Given / When
        var isMatch = AttachmentContentSignatureValidator.Matches(contentType, header);

        // Then
        Assert.True(isMatch);
    }

    [Theory]
    [InlineData("application/pdf", new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A })]
    [InlineData("image/png", new byte[] { 0x25, 0x50, 0x44, 0x46 })]
    [InlineData("image/jpeg", new byte[] { 0x25, 0x50, 0x44, 0x46 })]
    public void Given_HeaderDoesNotMatchTheDeclaredContentTypesSignature_When_Matches_Then_ReturnsFalse(string contentType, byte[] header)
    {
        // Given / When
        var isMatch = AttachmentContentSignatureValidator.Matches(contentType, header);

        // Then
        Assert.False(isMatch);
    }

    [Fact]
    public void Given_PlainTextBytesDeclaredAsPdf_When_Matches_Then_ReturnsFalse()
    {
        // Given
        var plainTextHeader = Encoding.UTF8.GetBytes("Hello world");

        // When
        var isMatch = AttachmentContentSignatureValidator.Matches("application/pdf", plainTextHeader);

        // Then
        Assert.False(isMatch);
    }

    [Fact]
    public void Given_HeaderShorterThanTheSignatureItIsCheckedAgainst_When_Matches_Then_ReturnsFalse()
    {
        // Given - only the first 2 of a genuine PDF signature's 4 bytes
        var truncatedHeader = new byte[] { 0x25, 0x50 };

        // When
        var isMatch = AttachmentContentSignatureValidator.Matches("application/pdf", truncatedHeader);

        // Then
        Assert.False(isMatch);
    }

    [Fact]
    public void Given_AnUnrecognizedContentType_When_Matches_Then_ReturnsFalse()
    {
        // Given - a valid PDF signature, but declared under a content type this validator has no
        // known signature for.
        var header = new byte[] { 0x25, 0x50, 0x44, 0x46 };

        // When
        var isMatch = AttachmentContentSignatureValidator.Matches("application/zip", header);

        // Then
        Assert.False(isMatch);
    }
}
