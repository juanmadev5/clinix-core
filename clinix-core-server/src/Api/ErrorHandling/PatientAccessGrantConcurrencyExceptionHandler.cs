using ClinixCore.Domain.PatientAccess;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a patient-access-grant persist attempt that lost two consecutive insert races to a 409
/// ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class PatientAccessGrantConcurrencyExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string PatientAccessGrantConcurrencyCode = "PATIENT_ACCESS_GRANT_CONCURRENCY_CONFLICT";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not PatientAccessGrantConcurrencyException)
        {
            return false;
        }

        httpContext.Response.StatusCode = StatusCodes.Status409Conflict;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = exception.Message,
                Extensions = { ["code"] = PatientAccessGrantConcurrencyCode }
            }
        });
    }
}
