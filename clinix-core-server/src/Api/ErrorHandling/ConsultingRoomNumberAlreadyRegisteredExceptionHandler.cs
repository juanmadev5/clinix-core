using ClinixCore.Domain.Corridors;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a consulting-room-number-already-registered conflict to a 409 ProblemDetails response.
/// Registered before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class ConsultingRoomNumberAlreadyRegisteredExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string ConsultingRoomNumberAlreadyRegisteredCode = "CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not ConsultingRoomNumberAlreadyRegisteredException)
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
                Extensions = { ["code"] = ConsultingRoomNumberAlreadyRegisteredCode }
            }
        });
    }
}
