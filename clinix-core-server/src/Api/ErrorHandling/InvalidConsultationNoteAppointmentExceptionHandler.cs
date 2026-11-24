using ClinixCore.Domain.ConsultationNotes;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a consultation note's AppointmentId that doesn't exist or belongs to a different patient
/// to a 400 ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it
/// gets first refusal.
/// </summary>
public sealed class InvalidConsultationNoteAppointmentExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string InvalidConsultationNoteAppointmentCode = "INVALID_CONSULTATION_NOTE_APPOINTMENT";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not InvalidConsultationNoteAppointmentException)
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
                Extensions = { ["code"] = InvalidConsultationNoteAppointmentCode }
            }
        });
    }
}
