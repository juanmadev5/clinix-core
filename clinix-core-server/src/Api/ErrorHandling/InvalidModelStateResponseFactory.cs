using System.Text.Json;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Reshapes `[ApiController]`'s automatic invalid-model-state 400 response - the one ASP.NET Core
/// returns itself when request-body deserialization fails before the action (and FluentValidation)
/// ever runs, e.g. an unrecognized or numeric <see cref="Role"/> value - into the same
/// `{"code": "VALIDATION_FAILED", "errors": [...]}` shape every other validation failure on this
/// API already returns via <see cref="ValidationExceptionHandler"/>, instead of the framework's
/// default body, which leaks the bound .NET type name and adds a spurious "the field is required"
/// entry for the whole request body.
/// </summary>
public static class InvalidModelStateResponseFactory
{
    private const string JsonPathPrefix = "$.";
    private const string MalformedBodyFieldName = "body";

    // "role" is currently the only enum-typed property bound straight from a request body
    // anywhere in this API; it gets a precise, closed-set message here. A future second such
    // property would need the same explicit case added below.
    private const string RoleFieldName = "role";

    public static IActionResult Create(ActionContext context)
    {
        var problemDetails = new ProblemDetails
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "One or more fields are invalid.",
            Extensions =
            {
                ["code"] = ValidationExceptionHandler.ValidationFailedCode,
                ["errors"] = BuildFieldErrors(context.ModelState)
            }
        };

        return new BadRequestObjectResult(problemDetails);
    }

    private static List<ValidationFieldError> BuildFieldErrors(ModelStateDictionary modelState)
    {
        // System.Text.Json reports a body-deserialization failure as a model-state entry keyed by
        // JSON path (e.g. "$.role"). The framework also adds a separate, unrelated entry for the
        // whole body parameter itself ("The request field is required.") - that one is only kept
        // as a fallback below, for the rarer case where no path-specific entry exists at all.
        var pathErrors = modelState
            .Where(entry => entry.Key.StartsWith(JsonPathPrefix, StringComparison.Ordinal) && HasErrors(entry.Value))
            .Select(entry => ToFieldError(entry.Key[JsonPathPrefix.Length..]))
            .ToList();

        if (pathErrors.Count > 0)
        {
            return pathErrors;
        }

        if (modelState.Values.Any(HasErrors))
        {
            return new List<ValidationFieldError>
            {
                new(MalformedBodyFieldName, "The request body is missing or malformed.")
            };
        }

        return new List<ValidationFieldError>();
    }

    private static bool HasErrors(ModelStateEntry? entry) => entry is { Errors.Count: > 0 };

    private static ValidationFieldError ToFieldError(string fieldName)
    {
        if (fieldName == RoleFieldName)
        {
            var allowedRoles = string.Join(", ", Enum.GetNames<Role>().Select(JsonNamingPolicy.SnakeCaseLower.ConvertName));
            return new ValidationFieldError(RoleFieldName, $"{RoleFieldName} must be one of: {allowedRoles}");
        }

        return new ValidationFieldError(fieldName, $"{fieldName} has an invalid value.");
    }
}
