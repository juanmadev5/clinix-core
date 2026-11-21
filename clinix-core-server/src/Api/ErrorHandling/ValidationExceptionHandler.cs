using System.Text.Json;
using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Maps a FluentValidation failure to a 400 ProblemDetails response with one entry per invalid
/// field. Registered before <see cref="GlobalExceptionHandler"/> so it gets first refusal - see
/// docs/conventions/backend/error-handling.md.
/// </summary>
public sealed class ValidationExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    internal const string ValidationFailedCode = "VALIDATION_FAILED";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not ValidationException validationException)
        {
            return false;
        }

        // PropertyName is the C# member name (e.g. "Email") - converted to this project's
        // snake_case wire convention (e.g. "email") so it matches the request body field it names.
        var fieldErrors = validationException.Errors
            .Select(failure => new ValidationFieldError(
                JsonNamingPolicy.SnakeCaseLower.ConvertName(failure.PropertyName),
                failure.ErrorMessage))
            .ToList();

        httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "One or more fields are invalid.",
                Extensions =
                {
                    ["code"] = ValidationFailedCode,
                    ["errors"] = fieldErrors
                }
            }
        });
    }
}
