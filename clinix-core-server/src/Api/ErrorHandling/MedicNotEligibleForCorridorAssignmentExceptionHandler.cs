using ClinixCore.Domain.MedicCorridorAssignments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a médico-corridor-assignment request whose médico has no consulting room number assigned
/// yet to a 400 ProblemDetails response. Registered before <see cref="GlobalExceptionHandler"/>
/// so it gets first refusal.
/// </summary>
public sealed class MedicNotEligibleForCorridorAssignmentExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string MedicNotEligibleForCorridorAssignmentCode = "MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not MedicNotEligibleForCorridorAssignmentException)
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
                Extensions = { ["code"] = MedicNotEligibleForCorridorAssignmentCode }
            }
        });
    }
}
