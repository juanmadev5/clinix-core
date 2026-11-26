using ClinixCore.Domain.TechnicalErrors;

namespace ClinixCore.Domain.Tests.TechnicalErrors;

public sealed class TechnicalErrorMessageSanitizerTests
{
    [Theory]
    [InlineData(
        "Failed to connect: Host=localhost;Port=5432;Password=super-secret;Database=postgres",
        "Failed to connect: Host=localhost;Port=5432;Password=***;Database=postgres")]
    [InlineData(
        "Connection string invalid: User Id=admin;Pwd=another-secret;",
        "Connection string invalid: User Id=admin;Pwd=***;")]
    [InlineData(
        "Signature mismatch for Access-Key=AKIAEXAMPLE1234567",
        "Signature mismatch for Access-Key=***")]
    public void Given_AMessageWithAConnectionStringCredential_When_Sanitize_Then_RedactsOnlyTheCredentialValue(string message, string expectedSanitizedMessage)
    {
        // Given / When
        var sanitizedMessage = TechnicalErrorMessageSanitizer.Sanitize(message);

        // Then
        Assert.Equal(expectedSanitizedMessage, sanitizedMessage);
    }

    [Fact]
    public void Given_AMessageWithABearerToken_When_Sanitize_Then_RedactsTheTokenValue()
    {
        // Given
        const string message = "Request failed, Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.signature";

        // When
        var sanitizedMessage = TechnicalErrorMessageSanitizer.Sanitize(message);

        // Then
        Assert.Equal("Request failed, Authorization: Bearer ***", sanitizedMessage);
    }

    [Fact]
    public void Given_AMessageWithNoCredentialShapedSubstring_When_Sanitize_Then_ReturnsItUnchanged()
    {
        // Given
        const string message = "Object reference not set to an instance of an object.";

        // When
        var sanitizedMessage = TechnicalErrorMessageSanitizer.Sanitize(message);

        // Then
        Assert.Equal(message, sanitizedMessage);
    }
}
