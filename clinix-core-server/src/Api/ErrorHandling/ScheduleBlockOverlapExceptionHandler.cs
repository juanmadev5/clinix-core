using ClinixCore.Domain.MedicSchedules;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps two overlapping requested schedule blocks to a 400 ProblemDetails response. Registered
/// before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class ScheduleBlockOverlapExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string ScheduleBlockOverlapCode = "SCHEDULE_BLOCK_OVERLAP";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not ScheduleBlockOverlapException)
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
                Extensions = { ["code"] = ScheduleBlockOverlapCode }
            }
        });
    }
}
