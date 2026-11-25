using ClinixCore.Domain.PatientAttachments;

namespace ClinixCore.Domain.Tests.PatientAttachments;

public sealed class PatientAttachmentFileNameSanitizerTests
{
    [Theory]
    [InlineData("lab-result.pdf", "lab-result.pdf")]
    [InlineData("  spaced-name.png  ", "spaced-name.png")]
    [InlineData("Resultado_2024.jpg", "Resultado_2024.jpg")]
    public void Given_AlreadySafeFileName_When_Sanitize_Then_ReturnsItUnchangedAfterTrimming(string fileName, string expected)
    {
        // Given / When
        var sanitized = PatientAttachmentFileNameSanitizer.Sanitize(fileName);

        // Then
        Assert.Equal(expected, sanitized);
    }

    [Theory]
    [InlineData("../../etc/passwd", "passwd")]
    [InlineData("/etc/passwd", "passwd")]
    public void Given_ForwardSlashPathTraversal_When_Sanitize_Then_StripsTheDirectoryPortion(string fileName, string expected)
    {
        // Given / When
        var sanitized = PatientAttachmentFileNameSanitizer.Sanitize(fileName);

        // Then
        Assert.Equal(expected, sanitized);
        Assert.DoesNotContain('/', sanitized);
        Assert.DoesNotContain('\\', sanitized);
    }

    [Fact]
    public void Given_BackslashPathTraversalSegments_When_Sanitize_Then_NeverContainsASeparator()
    {
        // Given
        const string fileName = @"..\..\etc\passwd";

        // When
        var sanitized = PatientAttachmentFileNameSanitizer.Sanitize(fileName);

        // Then - whichever characters survive, no path separator can ever reach the result, so it
        // can never be used to escape the fixed storage-key prefix it gets embedded into.
        Assert.DoesNotContain('/', sanitized);
        Assert.DoesNotContain('\\', sanitized);
    }

    [Theory]
    [InlineData("report<script>.pdf", "report_script_.pdf")]
    [InlineData("a b.png", "a_b.png")]
    public void Given_UnsafeCharacters_When_Sanitize_Then_ReplacesEachWithUnderscore(string fileName, string expected)
    {
        // Given / When
        var sanitized = PatientAttachmentFileNameSanitizer.Sanitize(fileName);

        // Then
        Assert.Equal(expected, sanitized);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("..")]
    [InlineData("___")]
    public void Given_NothingSafeRemainsAfterSanitizing_When_Sanitize_Then_FallsBackToAFixedName(string fileName)
    {
        // Given / When
        var sanitized = PatientAttachmentFileNameSanitizer.Sanitize(fileName);

        // Then
        Assert.Equal("attachment", sanitized);
    }
}
