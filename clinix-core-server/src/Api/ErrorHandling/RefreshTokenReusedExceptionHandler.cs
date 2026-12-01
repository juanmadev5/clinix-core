using ClinixCore.Domain.Auth;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a replayed (already-rotated-away) refresh token to a 401 ProblemDetails response - the
/// same status code as <see cref="RefreshTokenInvalidExceptionHandler"/>, but its own distinct
/// code/message, since the underlying cause (a possible theft) is worth surfacing differently in
/// logs/monitoring even though the caller-facing outcome is the same "log in again". Registered
/// before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class RefreshTokenReusedExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string RefreshTokenReusedCode = "REFRESH_TOKEN_REUSED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not RefreshTokenReusedException)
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
                Extensions = { ["code"] = RefreshTokenReusedCode }
            }
        });
    }
}
