namespace ClinixCore.Infrastructure.Persistence;

/// <summary>
/// Postgres schema names this project writes to. See docs/conventions/local-environment.md:
/// ClinixCore owns a dedicated schema in the shared "postgres" database, not a database of its own.
/// </summary>
internal static class SchemaNames
{
    internal const string ClinixCore = "clinixcore";
}
