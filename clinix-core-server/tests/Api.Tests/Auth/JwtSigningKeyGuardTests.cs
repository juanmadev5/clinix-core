using ClinixCore.Infrastructure.Auth;

namespace ClinixCore.Api.Tests.Auth;

public sealed class JwtSigningKeyGuardTests
{
    [Fact]
    public void Given_SigningKeyShorterThan32Bytes_When_EnsureSufficientLength_Then_ThrowsInvalidOperationException()
    {
        // Given - 31 ASCII bytes, one short of the 256-bit HMAC-SHA256 minimum.
        var tooShortSigningKey = new string('a', JwtSigningKeyGuard.MinimumSigningKeyBytes - 1);

        // When
        var act = () => JwtSigningKeyGuard.EnsureSufficientLength(tooShortSigningKey);

        // Then
        Assert.Throws<InvalidOperationException>(act);
    }

    [Fact]
    public void Given_SigningKeyOfExactly32Bytes_When_EnsureSufficientLength_Then_DoesNotThrow()
    {
        // Given
        var minimumLengthSigningKey = new string('a', JwtSigningKeyGuard.MinimumSigningKeyBytes);

        // When
        var act = () => JwtSigningKeyGuard.EnsureSufficientLength(minimumLengthSigningKey);

        // Then
        var exception = Record.Exception(act);
        Assert.Null(exception);
    }
}
