using ClinixCore.Domain.Appointments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a grid-valid but already-taken (or lost-the-race) appointment slot to a 409 ProblemDetails
/// response. Registered before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class AppointmentSlotUnavailableExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string AppointmentSlotUnavailableCode = "APPOINTMENT_SLOT_UNAVAILABLE";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not AppointmentSlotUnavailableException)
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
                Extensions = { ["code"] = AppointmentSlotUnavailableCode }
            }
        });
    }
}
