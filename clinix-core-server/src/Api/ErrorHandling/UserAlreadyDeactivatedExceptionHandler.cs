using ClinixCore.Domain.Users;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a deactivation attempt on an already-deactivated account to a 409 ProblemDetails response
/// - a conflict with the resource's current state, not a malformed request. Registered before
/// <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class UserAlreadyDeactivatedExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string UserAlreadyDeactivatedCode = "USER_ALREADY_DEACTIVATED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not UserAlreadyDeactivatedException)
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
                Extensions = { ["code"] = UserAlreadyDeactivatedCode }
            }
        });
    }
}
