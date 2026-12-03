using ClinixCore.Api.ErrorHandling;
using ClinixCore.Api.ModelBinding;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Routing;

namespace ClinixCore.Api.Tests.ErrorHandling;

public sealed class InvalidModelStateResponseFactoryTests
{
    private const string ValidationFailedCode = "VALIDATION_FAILED";

    private static ActionContext ActionContextWithModelState(ModelStateDictionary modelState) =>
        new(new DefaultHttpContext(), new RouteData(), new ActionDescriptor(), modelState);

    [Fact]
    public void Given_UnrecognizedRoleString_When_Create_Then_ReturnsValidationFailedWithAllowedRolesMessage()
    {
        // Given - mirrors what System.Text.Json actually reports for `"role": "superadmin"`:
        // a JSON-path-specific error plus the framework's own spurious top-level "required" entry.
        var modelState = new ModelStateDictionary();
        modelState.AddModelError(
            "$.role",
            "The JSON value could not be converted to ClinixCore.Application.Users.CreateUserRequest. Path: $.role | LineNumber: 0 | BytePositionInLine: 76.");
        modelState.AddModelError("request", "The request field is required.");

        // When
        var result = InvalidModelStateResponseFactory.Create(ActionContextWithModelState(modelState));

        // Then
        var badRequestResult = Assert.IsType<BadRequestObjectResult>(result);
        var problemDetails = Assert.IsType<ProblemDetails>(badRequestResult.Value);
        Assert.Equal(StatusCodes.Status400BadRequest, problemDetails.Status);
        Assert.Equal(ValidationFailedCode, problemDetails.Extensions["code"]);

        var fieldErrors = Assert.IsAssignableFrom<List<ValidationFieldError>>(problemDetails.Extensions["errors"]);
        var roleError = Assert.Single(fieldErrors);
        Assert.Equal("role", roleError.Field);
        Assert.Equal("role must be one of: sys_admin, admin, medic, special, reception, display", roleError.Message);
    }

    [Fact]
    public void Given_RawIntegerRole_When_Create_Then_ReturnsValidationFailedWithAllowedRolesMessage()
    {
        // Given - mirrors what System.Text.Json reports for `"role": 2`, rejected because the
        // global JsonStringEnumConverter is configured with allowIntegerValues: false.
        var modelState = new ModelStateDictionary();
        modelState.AddModelError(
            "$.role",
            "The JSON value could not be converted to ClinixCore.Application.Users.CreateUserRequest. Path: $.role | LineNumber: 0 | BytePositionInLine: 73.");
        modelState.AddModelError("request", "The request field is required.");

        // When
        var result = InvalidModelStateResponseFactory.Create(ActionContextWithModelState(modelState));

        // Then
        var badRequestResult = Assert.IsType<BadRequestObjectResult>(result);
        var problemDetails = Assert.IsType<ProblemDetails>(badRequestResult.Value);
        var fieldErrors = Assert.IsAssignableFrom<List<ValidationFieldError>>(problemDetails.Extensions["errors"]);
        var roleError = Assert.Single(fieldErrors);
        Assert.Equal("role", roleError.Field);
        Assert.Equal("role must be one of: sys_admin, admin, medic, special, reception, display", roleError.Message);
    }

    [Fact]
    public void Given_NoJsonPathSpecificError_When_Create_Then_ReturnsMalformedBodyError()
    {
        // Given - a totally malformed/empty body never produces a "$." path entry at all.
        var modelState = new ModelStateDictionary();
        modelState.AddModelError("request", "The request field is required.");

        // When
        var result = InvalidModelStateResponseFactory.Create(ActionContextWithModelState(modelState));

        // Then
        var badRequestResult = Assert.IsType<BadRequestObjectResult>(result);
        var problemDetails = Assert.IsType<ProblemDetails>(badRequestResult.Value);
        Assert.Equal(ValidationFailedCode, problemDetails.Extensions["code"]);
        var fieldErrors = Assert.IsAssignableFrom<List<ValidationFieldError>>(problemDetails.Extensions["errors"]);
        var bodyError = Assert.Single(fieldErrors);
        Assert.Equal("body", bodyError.Field);
    }

    [Fact]
    public void Given_WireFormatEnumQueryParameterFailedToBind_When_Create_Then_ReturnsThatParametersOwnBinderMessage()
    {
        // Given - a GET with no body at all, whose only model-state error comes from
        // WireFormatEnumModelBinder rejecting the "status" query parameter.
        var modelState = new ModelStateDictionary();
        modelState.AddModelError("status", "status must be one of: scheduled, cancelled, in_progress, completed");
        var actionDescriptor = new ActionDescriptor
        {
            Parameters =
            [
                new ParameterDescriptor
                {
                    Name = "status",
                    ParameterType = typeof(string),
                    BindingInfo = new BindingInfo { BinderType = typeof(WireFormatEnumModelBinder), BinderModelName = "status" }
                }
            ]
        };
        var actionContext = new ActionContext(new DefaultHttpContext(), new RouteData(), actionDescriptor, modelState);

        // When
        var result = InvalidModelStateResponseFactory.Create(actionContext);

        // Then
        var badRequestResult = Assert.IsType<BadRequestObjectResult>(result);
        var problemDetails = Assert.IsType<ProblemDetails>(badRequestResult.Value);
        Assert.Equal(ValidationFailedCode, problemDetails.Extensions["code"]);
        var fieldErrors = Assert.IsAssignableFrom<List<ValidationFieldError>>(problemDetails.Extensions["errors"]);
        var statusError = Assert.Single(fieldErrors);
        Assert.Equal("status", statusError.Field);
        Assert.Equal("status must be one of: scheduled, cancelled, in_progress, completed", statusError.Message);
    }
}
