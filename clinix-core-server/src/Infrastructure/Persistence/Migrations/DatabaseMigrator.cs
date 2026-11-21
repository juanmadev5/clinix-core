using System.Reflection;
using DbUp;
using Npgsql;

namespace ClinixCore.Infrastructure.Persistence.Migrations;

/// <summary>
/// Applies pending DbUp scripts to the "clinixcore" schema. The whole run is wrapped in a
/// Postgres advisory lock so that, if more than one instance of this app starts at the same
/// time, only one of them actually runs the migration while the others wait and then find
/// nothing left to do.
/// </summary>
public static class DatabaseMigrator
{
    // The value itself is arbitrary - advisory locks are identified purely by this number, so
    // the only requirement is that it stays fixed and doesn't collide with another advisory
    // lock use on this shared Postgres instance (see docs/conventions/local-environment.md).
    private const long MigrationAdvisoryLockKey = 2026_1121_01;

    public static void Migrate(string connectionString)
    {
        using var connection = new NpgsqlConnection(connectionString);
        connection.Open();

        AcquireAdvisoryLock(connection);
        try
        {
            PerformUpgrade(connectionString);
        }
        finally
        {
            ReleaseAdvisoryLock(connection);
        }
    }

    private static void PerformUpgrade(string connectionString)
    {
        var upgrader = DeployChanges.To
            .PostgresqlDatabase(connectionString, SchemaNames.ClinixCore)
            .WithScriptsEmbeddedInAssembly(Assembly.GetExecutingAssembly())
            .WithTransactionPerScript()
            .LogToConsole()
            .Build();

        var result = upgrader.PerformUpgrade();
        if (!result.Successful)
        {
            throw new InvalidOperationException("Database migration failed.", result.Error);
        }
    }

    private static void AcquireAdvisoryLock(NpgsqlConnection connection)
    {
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT pg_advisory_lock($1)";
        command.Parameters.AddWithValue(MigrationAdvisoryLockKey);
        command.ExecuteNonQuery();
    }

    private static void ReleaseAdvisoryLock(NpgsqlConnection connection)
    {
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT pg_advisory_unlock($1)";
        command.Parameters.AddWithValue(MigrationAdvisoryLockKey);
        command.ExecuteNonQuery();
    }
}
