using ClinixCore.Domain.Medics;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a médico-scoped path parameter that doesn't resolve to an existing médico to a 404
/// ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class MedicNotFoundExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string MedicNotFoundCode = "MEDIC_NOT_FOUND";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not MedicNotFoundException)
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
                Extensions = { ["code"] = MedicNotFoundCode }
            }
        });
    }
}
