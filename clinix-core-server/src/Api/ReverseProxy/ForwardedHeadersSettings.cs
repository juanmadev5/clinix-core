namespace ClinixCore.Api.ReverseProxy;

/// <summary>
/// Bound from the "ForwardedHeaders" configuration section. Each entry in TrustedNetworks is one
/// CIDR range (e.g. "172.28.0.0/16") whose immediate peer is trusted to supply this instance's
/// X-Forwarded-For/-Proto/-Host - a real deployment sets this to whatever network its own reverse
/// proxy/load balancer actually sits on, which varies per instance and can't be a single value
/// baked into the app. Left empty (the default, and what the committed appsettings.json ships),
/// forwarded-header processing is disabled entirely rather than left open to every caller - see
/// ForwardedHeadersServiceCollectionExtensions for why that's the safe behavior here.
/// </summary>
public sealed class ForwardedHeadersSettings
{
    public const string SectionName = "ForwardedHeaders";

    public IReadOnlyList<string> TrustedNetworks { get; init; } = [];

    public int ForwardLimit { get; init; } = 1;
}
