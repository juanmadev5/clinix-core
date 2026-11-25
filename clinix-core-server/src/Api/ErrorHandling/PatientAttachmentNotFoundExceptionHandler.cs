using ClinixCore.Domain.PatientAttachments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps an attachment id that doesn't resolve to an existing patient attachment to a 404
/// ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets first
/// refusal.
/// </summary>
public sealed class PatientAttachmentNotFoundExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string PatientAttachmentNotFoundCode = "PATIENT_ATTACHMENT_NOT_FOUND";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not PatientAttachmentNotFoundException)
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
                Extensions = { ["code"] = PatientAttachmentNotFoundCode }
            }
        });
    }
}
