using ClinixCore.Domain.PatientMedicalBackground;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps an entry id that doesn't resolve to an existing patient medical background entry to a 404
/// ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets first
/// refusal.
/// </summary>
public sealed class PatientMedicalBackgroundEntryNotFoundExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string PatientMedicalBackgroundEntryNotFoundCode = "PATIENT_MEDICAL_BACKGROUND_ENTRY_NOT_FOUND";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not PatientMedicalBackgroundEntryNotFoundException)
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
                Extensions = { ["code"] = PatientMedicalBackgroundEntryNotFoundCode }
            }
        });
    }
}
