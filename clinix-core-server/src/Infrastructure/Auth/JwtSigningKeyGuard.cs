using System.Text;

namespace ClinixCore.Infrastructure.Auth;

/// <summary>
/// Fails fast at startup if the configured JWT signing key is too weak for HMAC-SHA256, which
/// needs at least 256 bits (32 bytes) of key material - a shorter key is weak enough to be
/// brute-forced. Without this check, JwtTokenIssuer and the JWT Bearer validation set up in
/// Api/Program.cs would both silently accept it.
/// </summary>
public static class JwtSigningKeyGuard
{
    public const int MinimumSigningKeyBytes = 32;

    public static void EnsureSufficientLength(string signingKey)
    {
        if (Encoding.UTF8.GetByteCount(signingKey) < MinimumSigningKeyBytes)
        {
            throw new InvalidOperationException(
                $"'{JwtOptions.SectionName}:SigningKey' must be at least {MinimumSigningKeyBytes} bytes long for HMAC-SHA256.");
        }
    }
}
