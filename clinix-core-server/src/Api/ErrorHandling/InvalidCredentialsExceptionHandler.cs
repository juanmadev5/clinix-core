using ClinixCore.Domain.Users;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a failed login attempt to a 401 ProblemDetails response. Registered before
/// <see cref="GlobalExceptionHandler"/> so it gets first refusal - see
/// docs/conventions/backend/error-handling.md.
/// </summary>
public sealed class InvalidCredentialsExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string InvalidCredentialsCode = "INVALID_CREDENTIALS";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not InvalidCredentialsException)
        {
            return false;
        }

        httpContext.Response.StatusCode = StatusCodes.Status401Unauthorized;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = exception.Message,
                Extensions = { ["code"] = InvalidCredentialsCode }
            }
        });
    }
}
