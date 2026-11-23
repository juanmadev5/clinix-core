using Asp.Versioning;
using ClinixCore.Api.RateLimiting;
using ClinixCore.Application.Auth;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Self-issued authentication. No external identity provider is involved - tokens are issued and
/// validated entirely by this application.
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
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicyNames.Login)]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<LoginResponse>> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        await loginRequestValidator.ValidateAndThrowAsync(request, cancellationToken);
        var response = await authenticationService.LoginAsync(request, cancellationToken);
        return Ok(response);
    }
}
