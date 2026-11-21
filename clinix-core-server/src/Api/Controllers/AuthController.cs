using Asp.Versioning;
using ClinixCore.Application.Auth;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Self-issued authentication. No external identity provider - see
/// docs/conventions/backend/coding-standards.md.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/auth")]
public sealed class AuthController(
    IValidator<LoginRequest> loginRequestValidator,
    IAuthenticationService authenticationService) : ControllerBase
{
    /// <summary>
    /// Authenticates a user with an email and password and issues a JWT access token.
    /// </summary>
    [HttpPost("login")]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResponse>> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        await loginRequestValidator.ValidateAndThrowAsync(request, cancellationToken);
        var response = await authenticationService.LoginAsync(request, cancellationToken);
        return Ok(response);
    }
}
