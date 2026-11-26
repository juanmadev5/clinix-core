using ClinixCore.Domain.Appointments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a call-next attempt with nobody left waiting to a 404 ProblemDetails response. Registered
/// before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class NoAppointmentWaitingExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string NoAppointmentWaitingCode = "NO_APPOINTMENT_WAITING";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not NoAppointmentWaitingException)
        {
            return false;
        }

        httpContext.Response.StatusCode = StatusCodes.Status404NotFound;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = exception.Message,
                Extensions = { ["code"] = NoAppointmentWaitingCode }
            }
        });
    }
}
