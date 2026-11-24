using ClinixCore.Domain.Users;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a request blocked by a pending forced password change to a 403 ProblemDetails response.
/// Registered before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class PasswordChangeRequiredExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string PasswordChangeRequiredCode = "PASSWORD_CHANGE_REQUIRED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not PasswordChangeRequiredException)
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
                Extensions = { ["code"] = PasswordChangeRequiredCode }
            }
        });
    }
}
