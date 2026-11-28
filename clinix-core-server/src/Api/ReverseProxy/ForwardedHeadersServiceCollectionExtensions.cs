using Microsoft.AspNetCore.HttpOverrides;

namespace ClinixCore.Api.ReverseProxy;

/// <summary>
/// Wires up the Forwarded Headers middleware from ForwardedHeadersSettings instead of a trusted
/// network hardcoded in code, so each real deployment - its own reverse proxy, its own network -
/// configures this via its own configuration/environment variables, no rebuild needed.
/// </summary>
public static class ForwardedHeadersServiceCollectionExtensions
{
    public static IServiceCollection AddConfiguredForwardedHeaders(this IServiceCollection services, IConfiguration configuration)
    {
        var settings = configuration.GetSection(ForwardedHeadersSettings.SectionName).Get<ForwardedHeadersSettings>()
            ?? new ForwardedHeadersSettings();

        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();

            if (settings.TrustedNetworks.Count == 0)
            {
                // The middleware only runs its known-proxy check when KnownIPNetworks or
                // KnownProxies is non-empty; leaving both empty (as just cleared above) skips that
                // check entirely and trusts every caller's forwarded headers, not none. Disabling
                // header processing outright, confirmed against the middleware's own source, is
                // the actual safe default when no trusted network is configured - it never spoofs
                // the client IP/scheme instead of failing open.
                options.ForwardedHeaders = ForwardedHeaders.None;
                return;
            }

            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost;
            options.ForwardLimit = settings.ForwardLimit;

            foreach (var trustedNetwork in settings.TrustedNetworks)
            {
                options.KnownIPNetworks.Add(ParseTrustedNetwork(trustedNetwork));
            }
        });

        return services;
    }

    private static System.Net.IPNetwork ParseTrustedNetwork(string trustedNetwork)
    {
        if (!System.Net.IPNetwork.TryParse(trustedNetwork, out var parsedNetwork))
        {
            throw new InvalidOperationException(
                $"'{ForwardedHeadersSettings.SectionName}:TrustedNetworks' contains an invalid network '{trustedNetwork}' - expected CIDR notation, e.g. '172.28.0.0/16'.");
        }

        return parsedNetwork;
    }
}
