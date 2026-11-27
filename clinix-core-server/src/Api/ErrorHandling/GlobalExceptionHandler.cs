using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Last-resort handler for any exception that escapes every other layer - every other, more
/// specific domain exception already has its own IExceptionHandler mapping it to an expected 4xx
/// response, so anything reaching here is a genuine, unanticipated technical failure. Maps it to an
/// RFC 7807 ProblemDetails response and logs it via Serilog, but never surfaces the raw exception
/// message to the caller.
/// </summary>
public sealed class GlobalExceptionHandler(
    IProblemDetailsService problemDetailsService,
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    internal const string InternalServerErrorCode = "INTERNAL_SERVER_ERROR";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        logger.LogError(
            exception,
            "Unhandled exception while processing {RequestMethod} {RequestPath}",
            httpContext.Request.Method,
            httpContext.Request.Path);

        httpContext.Response.StatusCode = StatusCodes.Status500InternalServerError;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "An unexpected error occurred.",
                Extensions = { ["code"] = InternalServerErrorCode }
            }
        });
    }
}
