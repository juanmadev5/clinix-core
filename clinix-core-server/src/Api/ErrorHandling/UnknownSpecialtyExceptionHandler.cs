using ClinixCore.Domain.MedicSpecialties;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a médico-specialty-enablement request referencing a nonexistent specialty id to a 400
/// ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class UnknownSpecialtyExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string UnknownSpecialtyCode = "UNKNOWN_SPECIALTY";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not UnknownSpecialtyException)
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
                Extensions = { ["code"] = UnknownSpecialtyCode }
            }
        });
    }
}
