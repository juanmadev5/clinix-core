namespace ClinixCore.Api.Observability;

/// <summary>
/// Bound from the "Observability" configuration section. Read directly from configuration in
/// Program.cs's bootstrap Serilog setup, the same way JwtOptions is read there before the DI
/// container exists - the Loki sink has to be wired up before any service can be resolved.
/// </summary>
public sealed class ObservabilityOptions
{
    public const string SectionName = "Observability";

    public required string LokiUrl { get; init; }
}
