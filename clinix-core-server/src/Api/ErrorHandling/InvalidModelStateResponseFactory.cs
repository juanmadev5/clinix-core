using System.Text.Json;
using ClinixCore.Api.ModelBinding;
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
                ["errors"] = BuildFieldErrors(context)
            }
        };

        return new BadRequestObjectResult(problemDetails);
    }

    private static List<ValidationFieldError> BuildFieldErrors(ActionContext context)
    {
        var modelState = context.ModelState;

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

        var wireFormatEnumErrors = BuildWireFormatEnumParameterErrors(context);
        if (wireFormatEnumErrors.Count > 0)
        {
            return wireFormatEnumErrors;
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

    /// <summary>
    /// A query parameter bound through <see cref="WireFormatEnumModelBinder"/> reports its own
    /// error message - built by that binder from the parameter name and the accepted wire names,
    /// never from the rejected value - so it's surfaced as is, instead of falling through to the
    /// misleading "request body is missing or malformed" fallback below on a request with no body.
    /// </summary>
    private static List<ValidationFieldError> BuildWireFormatEnumParameterErrors(ActionContext context) =>
        context.ActionDescriptor.Parameters
            .Where(parameter => parameter.BindingInfo?.BinderType == typeof(WireFormatEnumModelBinder))
            .Select(parameter => parameter.BindingInfo!.BinderModelName ?? parameter.Name)
            .Where(modelName => HasErrors(context.ModelState[modelName]))
            .Select(modelName => new ValidationFieldError(modelName, context.ModelState[modelName]!.Errors[0].ErrorMessage))
            .ToList();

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
