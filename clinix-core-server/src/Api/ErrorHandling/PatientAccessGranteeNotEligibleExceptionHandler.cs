using ClinixCore.Domain.PatientAccess;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a patient-access-grant request whose grantee isn't an existing medic/special account to a
/// 400 ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/> so it gets
/// first refusal.
/// </summary>
public sealed class PatientAccessGranteeNotEligibleExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string PatientAccessGranteeNotEligibleCode = "PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not PatientAccessGranteeNotEligibleException)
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
                Extensions = { ["code"] = PatientAccessGranteeNotEligibleCode }
            }
        });
    }
}
