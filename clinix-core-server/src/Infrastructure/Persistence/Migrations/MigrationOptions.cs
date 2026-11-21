namespace ClinixCore.Infrastructure.Persistence.Migrations;

/// <summary>
/// Bound from the "Migrations" configuration section. Lets each environment decide whether
/// this process is the one allowed to apply pending DbUp scripts on startup.
/// </summary>
public sealed class MigrationOptions
{
    public const string SectionName = "Migrations";

    public bool RunOnStartup { get; init; }
}
