using ClinixCore.Domain.Appointments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a call-next attempt while the médico already has an in-progress appointment to a 409
/// ProblemDetails response - a conflict with the médico's current queue state. Registered before
/// <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class MedicAlreadyAttendingExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string MedicAlreadyAttendingCode = "MEDIC_ALREADY_ATTENDING";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not MedicAlreadyAttendingException)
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
                Extensions = { ["code"] = MedicAlreadyAttendingCode }
            }
        });
    }
}
