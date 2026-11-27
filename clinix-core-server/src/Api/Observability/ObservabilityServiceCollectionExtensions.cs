using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;

namespace ClinixCore.Api.Observability;

/// <summary>
/// OpenTelemetry metrics for Prometheus to scrape at GET /metrics (wired up in Program.cs via
/// MapPrometheusScrapingEndpoint): ASP.NET Core's own built-in HTTP request metrics, plus process
/// (CPU/memory/threads) and .NET runtime (GC, thread pool) metrics. Traces/logs aren't wired through
/// OpenTelemetry here - Serilog already owns structured logging (see Program.cs's logger setup),
/// and no distributed tracing need exists yet with a single backend instance.
/// </summary>
public static class ObservabilityServiceCollectionExtensions
{
    public static IServiceCollection AddObservabilityMetrics(this IServiceCollection services, string serviceName)
    {
        services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService(serviceName))
            .WithMetrics(metrics => metrics
                .AddAspNetCoreInstrumentation()
                .AddProcessInstrumentation()
                .AddRuntimeInstrumentation()
                .AddPrometheusExporter());

        return services;
    }
}
