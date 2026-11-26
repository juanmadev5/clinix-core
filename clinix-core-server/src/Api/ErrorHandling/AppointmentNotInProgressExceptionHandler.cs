using ClinixCore.Domain.Appointments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a complete attempt on an appointment that isn't currently in progress to a 409
/// ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class AppointmentNotInProgressExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string AppointmentNotInProgressCode = "APPOINTMENT_NOT_IN_PROGRESS";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not AppointmentNotInProgressException)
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
                Extensions = { ["code"] = AppointmentNotInProgressCode }
            }
        });
    }
}
