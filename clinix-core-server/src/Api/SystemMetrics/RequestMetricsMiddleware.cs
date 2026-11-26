using System.Diagnostics;
using ClinixCore.Api.Controllers;
using ClinixCore.Domain.SystemMetrics;

namespace ClinixCore.Api.SystemMetrics;

/// <summary>
/// Times every request end to end and records it against IRequestMetricsRecorder, feeding the
/// sys_admin live system-metrics snapshot's HTTP-activity figures. Records the request regardless
/// of outcome (success, handled error, or unhandled exception), since "requests served" should
/// count all of them. Excludes the system-metrics endpoint's own calls, since its CPU-sampling delay
/// would otherwise dominate the very latency figure it reports.
/// </summary>
public sealed class RequestMetricsMiddleware(RequestDelegate next, IRequestMetricsRecorder requestMetricsRecorder)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var requestStartedAt = Stopwatch.GetTimestamp();

        try
        {
            await next(context);
        }
        finally
        {
            if (!context.Request.Path.StartsWithSegments(SystemMetricsController.Route))
            {
                requestMetricsRecorder.RecordRequest(Stopwatch.GetElapsedTime(requestStartedAt).TotalMilliseconds);
            }
        }
    }
}

public static class RequestMetricsMiddlewareExtensions
{
    public static IApplicationBuilder UseRequestMetrics(this IApplicationBuilder app) =>
        app.UseMiddleware<RequestMetricsMiddleware>();
}
