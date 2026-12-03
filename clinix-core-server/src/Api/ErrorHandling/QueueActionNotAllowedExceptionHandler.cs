using ClinixCore.Domain.Appointments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a read/call-next/complete attempt against a different médico's queue/appointment to a 403
/// ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class QueueActionNotAllowedExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string QueueActionNotAllowedCode = "QUEUE_ACTION_NOT_ALLOWED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not QueueActionNotAllowedException)
        {
            return false;
        }

        httpContext.Response.StatusCode = StatusCodes.Status403Forbidden;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status403Forbidden,
                Title = exception.Message,
                Extensions = { ["code"] = QueueActionNotAllowedCode }
            }
        });
    }
}
