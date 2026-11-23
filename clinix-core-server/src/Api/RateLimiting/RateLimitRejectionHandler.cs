using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ClinixCore.Api.RateLimiting;

/// <summary>
/// Maps a rate-limited request to a 429 RFC 7807 ProblemDetails response, mirroring the shape
/// every other error response in this API uses. Assigned to RateLimiterOptions.OnRejected in
/// Program.cs - this writes the 429 response directly and never throws, so a rejection never
/// reaches IExceptionHandler, regardless of where UseRateLimiter() sits relative to
/// UseExceptionHandler() in the middleware pipeline.
/// </summary>
public static class RateLimitRejectionHandler
{
    internal const string RateLimitExceededCode = "RATE_LIMIT_EXCEEDED";

    public static async ValueTask WriteRejectionAsync(OnRejectedContext context, CancellationToken cancellationToken)
    {
        var httpContext = context.HttpContext;
        httpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;

        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            httpContext.Response.Headers.RetryAfter =
                ((long)Math.Ceiling(retryAfter.TotalSeconds)).ToString(NumberFormatInfo.InvariantInfo);
        }

        var problemDetailsService = httpContext.RequestServices.GetRequiredService<IProblemDetailsService>();

        await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status429TooManyRequests,
                Title = "Too many requests. Please try again later.",
                Extensions = { ["code"] = RateLimitExceededCode }
            }
        });
    }
}
