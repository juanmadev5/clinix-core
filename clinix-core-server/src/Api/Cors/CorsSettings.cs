namespace ClinixCore.Api.Cors;

/// <summary>
/// Bound from the "Cors" configuration section. Each entry in AllowedOrigins is one exact origin
/// (scheme + host + port, e.g. "http://localhost:5173") a browser-based client is trusted to call
/// this instance from - a real deployment sets this to whatever origin its own frontend is
/// actually served from, which varies per instance and can't be a single value baked into the
/// app. Left empty (the default, and what the committed appsettings.json ships), no origin is
/// ever allowed rather than every origin - see CorsServiceCollectionExtensions for why that's the
/// safe behavior here.
/// </summary>
public sealed class CorsSettings
{
    public const string SectionName = "Cors";

    public IReadOnlyList<string> AllowedOrigins { get; init; } = [];
}
