using ClinixCore.Domain.PatientMedicalBackground;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a deactivation attempt on an already-inactive patient medical background entry to a 409
/// ProblemDetails response - a conflict with the resource's current state, not a malformed
/// request. Registered before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class PatientMedicalBackgroundEntryAlreadyDeactivatedExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string PatientMedicalBackgroundEntryAlreadyDeactivatedCode = "PATIENT_MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not PatientMedicalBackgroundEntryAlreadyDeactivatedException)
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
                Extensions = { ["code"] = PatientMedicalBackgroundEntryAlreadyDeactivatedCode }
            }
        });
    }
}
