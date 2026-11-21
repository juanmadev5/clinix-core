using Microsoft.Extensions.Configuration;

namespace ClinixCore.Infrastructure;

/// <summary>
/// Keys of the "ConnectionStrings" configuration section, as read via <c>IConfiguration.GetConnectionString</c>.
/// </summary>
internal static class ConnectionStringNames
{
    internal const string Postgres = "Postgres";
    internal const string Redis = "Redis";

    /// <summary>
    /// Reads the Postgres connection string, throwing if it's missing from configuration.
    /// </summary>
    internal static string RequirePostgres(IConfiguration configuration) =>
        configuration.GetConnectionString(Postgres)
            ?? throw new InvalidOperationException($"Missing connection string '{Postgres}'.");
}
