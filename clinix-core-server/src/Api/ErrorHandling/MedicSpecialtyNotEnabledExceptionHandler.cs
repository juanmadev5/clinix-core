using ClinixCore.Domain.MedicSpecialties;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a médico/specialty pair where the médico doesn't have that specialty enabled to a 404
/// ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class MedicSpecialtyNotEnabledExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string MedicSpecialtyNotEnabledCode = "MEDIC_SPECIALTY_NOT_ENABLED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not MedicSpecialtyNotEnabledException)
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
                Extensions = { ["code"] = MedicSpecialtyNotEnabledCode }
            }
        });
    }
}
