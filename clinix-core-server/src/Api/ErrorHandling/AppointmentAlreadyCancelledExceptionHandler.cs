using ClinixCore.Domain.Appointments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a cancel/reschedule attempt on an already-cancelled appointment to a 409 ProblemDetails
/// response - a conflict with the resource's current state, not a malformed request. Registered
/// before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class AppointmentAlreadyCancelledExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string AppointmentAlreadyCancelledCode = "APPOINTMENT_ALREADY_CANCELLED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not AppointmentAlreadyCancelledException)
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
                Extensions = { ["code"] = AppointmentAlreadyCancelledCode }
            }
        });
    }
}
