using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace ClinixCore.Infrastructure.Persistence.Migrations;

public static class MigrationStartupExtensions
{
    /// <summary>
    /// Runs pending DbUp scripts against Postgres, but only when "Migrations:RunOnStartup" is
    /// enabled for the current environment.
    /// </summary>
    public static void ApplyPendingMigrations(this IServiceProvider services, IConfiguration configuration)
    {
        var migrationOptions = services.GetRequiredService<IOptions<MigrationOptions>>().Value;
        if (!migrationOptions.RunOnStartup)
        {
            return;
        }

        var connectionString = ConnectionStringNames.RequirePostgres(configuration);

        DatabaseMigrator.Migrate(connectionString);
    }
}
