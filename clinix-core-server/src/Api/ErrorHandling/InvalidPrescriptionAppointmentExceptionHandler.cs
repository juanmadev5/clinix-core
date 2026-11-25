using ClinixCore.Domain.Prescriptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a prescription's AppointmentId that doesn't exist or belongs to a different patient to a
/// 400 ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class InvalidPrescriptionAppointmentExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string InvalidPrescriptionAppointmentCode = "INVALID_PRESCRIPTION_APPOINTMENT";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not InvalidPrescriptionAppointmentException)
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
                Extensions = { ["code"] = InvalidPrescriptionAppointmentCode }
            }
        });
    }
}
