using Microsoft.Extensions.Configuration;

namespace ClinixCore.Infrastructure;

/// <summary>
/// Keys of the "ConnectionStrings" configuration section, as read via <c>IConfiguration.GetConnectionString</c>.
/// Public (not internal) because the Api project's own SignalR Redis backplane setup
/// (<c>AddStackExchangeRedis</c> in Program.cs) needs the exact same connection string this
/// project's cache/health-check setup already uses - see <see cref="InfrastructureServiceCollectionExtensions"/>.
/// </summary>
public static class ConnectionStringNames
{
    internal const string Postgres = "Postgres";
    public const string Redis = "Redis";

    /// <summary>
    /// Reads the Postgres connection string, throwing if it's missing from configuration.
    /// </summary>
    internal static string RequirePostgres(IConfiguration configuration) =>
        configuration.GetConnectionString(Postgres)
            ?? throw new InvalidOperationException($"Missing connection string '{Postgres}'.");

    /// <summary>
    /// Reads the Redis connection string, throwing if it's missing from configuration.
    /// </summary>
    public static string RequireRedis(IConfiguration configuration) =>
        configuration.GetConnectionString(Redis)
            ?? throw new InvalidOperationException($"Missing connection string '{Redis}'.");
}
