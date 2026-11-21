using Serilog.Context;

namespace ClinixCore.Api.Correlation;

/// <summary>
/// Ensures every request carries an "X-Correlation-Id": reuses the caller's own value when
/// present, otherwise generates one, echoes it back on the response, and pushes it onto the
/// Serilog log context so every log line for this request can be traced back to it.
/// </summary>
public sealed class CorrelationIdMiddleware(RequestDelegate next)
{
    public const string HeaderName = "X-Correlation-Id";

    public async Task InvokeAsync(HttpContext context)
    {
        var correlationId = context.Request.Headers.TryGetValue(HeaderName, out var existingHeaderValue)
            && !string.IsNullOrWhiteSpace(existingHeaderValue)
                ? existingHeaderValue.ToString()
                : Guid.NewGuid().ToString();

        context.Response.Headers[HeaderName] = correlationId;

        using (LogContext.PushProperty("CorrelationId", correlationId))
        {
            await next(context);
        }
    }
}

public static class CorrelationIdMiddlewareExtensions
{
    public static IApplicationBuilder UseCorrelationId(this IApplicationBuilder app) =>
        app.UseMiddleware<CorrelationIdMiddleware>();
}
