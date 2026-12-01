using ClinixCore.Domain.Auth;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps an unknown/expired/already-logged-out refresh token to a 401 ProblemDetails response.
/// Registered before <see cref="GlobalExceptionHandler"/> so it gets first refusal.
/// </summary>
public sealed class RefreshTokenInvalidExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string RefreshTokenInvalidCode = "REFRESH_TOKEN_INVALID";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not RefreshTokenInvalidException)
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
                Extensions = { ["code"] = RefreshTokenInvalidCode }
            }
        });
    }
}
