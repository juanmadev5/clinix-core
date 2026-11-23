using ClinixCore.Domain.Specialties;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a disallowed specialty-creation attempt to a 403 ProblemDetails response. Registered
/// before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class SpecialtyCreationNotAllowedExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string SpecialtyCreationNotAllowedCode = "SPECIALTY_CREATION_NOT_ALLOWED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not SpecialtyCreationNotAllowedException)
        {
            return false;
        }

        httpContext.Response.StatusCode = StatusCodes.Status403Forbidden;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status403Forbidden,
                Title = exception.Message,
                Extensions = { ["code"] = SpecialtyCreationNotAllowedCode }
            }
        });
    }
}
