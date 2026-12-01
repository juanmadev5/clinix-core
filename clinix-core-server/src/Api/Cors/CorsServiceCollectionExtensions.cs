namespace ClinixCore.Api.Cors;

/// <summary>
/// Wires up the CORS middleware from CorsSettings instead of a hardcoded frontend origin, so each
/// real deployment - its own frontend, its own origin - configures this via its own
/// configuration/environment variables, no rebuild needed. AllowAnyOrigin() is never used here:
/// an explicit origin allow-list is this project's standing security posture for CORS, not a
/// one-off decision for the dev frontend specifically. That explicit allow-list is also what
/// makes AllowCredentials() below valid in the first place - the CORS spec forbids combining it
/// with a wildcard origin, and ASP.NET Core's own CORS middleware throws at request time if a
/// policy ever ends up doing both.
/// </summary>
public static class CorsServiceCollectionExtensions
{
    public static IServiceCollection AddConfiguredCors(this IServiceCollection services, IConfiguration configuration)
    {
        var settings = configuration.GetSection(CorsSettings.SectionName).Get<CorsSettings>()
            ?? new CorsSettings();

        services.AddCors(options =>
        {
            // An empty AllowedOrigins list (the default) results in WithOrigins() being called
            // with no arguments, so no origin ever matches this policy - the same fail-closed
            // default ForwardedHeadersServiceCollectionExtensions uses when its own trusted-network
            // list is empty, rather than silently allowing every origin.
            // AllowCredentials() is required for the browser to send the httpOnly refresh-token
            // cookie cross-origin (the frontend and this API sit on different ports/origins even
            // in local dev) - see ClinixCore.Api.Auth.RefreshTokenCookie. Safe to combine with
            // AllowCredentials() specifically because WithOrigins() above is always an explicit
            // allow-list, never AllowAnyOrigin().
            options.AddPolicy(CorsPolicyNames.Frontend, policy => policy
                .WithOrigins(settings.AllowedOrigins.ToArray())
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials());
        });

        return services;
    }
}
