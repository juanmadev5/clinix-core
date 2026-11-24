using ClinixCore.Domain.Appointments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a requested start time that doesn't align with the médico's schedule/duration grid to a
/// 400 ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class InvalidAppointmentSlotExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string InvalidAppointmentSlotCode = "INVALID_APPOINTMENT_SLOT";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not InvalidAppointmentSlotException)
        {
            return false;
        }

        httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = exception.Message,
                Extensions = { ["code"] = InvalidAppointmentSlotCode }
            }
        });
    }
}
