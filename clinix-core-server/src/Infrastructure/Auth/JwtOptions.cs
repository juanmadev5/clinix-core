namespace ClinixCore.Infrastructure.Auth;

/// <summary>
/// Bound from the "Jwt" configuration section. Backs both token issuance (JwtTokenIssuer below)
/// and the JWT Bearer validation wired up in Api/Program.cs - both must agree on the exact same
/// signing key, issuer, and audience for a token to validate.
/// </summary>
public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    public required string SigningKey { get; init; }

    public required string Issuer { get; init; }

    public required string Audience { get; init; }

    public int ExpiryMinutes { get; init; } = 15;
}
