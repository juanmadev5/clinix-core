using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Api.Authorization;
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
    IAuthenticationService authenticationService,
    IValidator<ChangePasswordRequest> changePasswordRequestValidator,
    IChangePasswordService changePasswordService) : ControllerBase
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

    /// <summary>
    /// Self-service password change: validates the current password, then persists the new one
    /// and clears any pending forced-change state. The one endpoint exempt from
    /// <see cref="AccountStatusAuthorizationFilter"/>'s forced-password-change gate - it must stay
    /// reachable precisely while that state is pending, since it's the only way out of it.
    /// Rate-limited like <see cref="Login"/> because it verifies a submitted password against a
    /// stored hash the same way - without a limit, a stolen token of any role becomes an
    /// unlimited password-guessing oracle against its own account.
    /// </summary>
    [HttpPost("change-password")]
    [ExemptFromPasswordChangeGate]
    [EnableRateLimiting(RateLimitPolicyNames.Login)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequest request,
        CancellationToken cancellationToken)
    {
        await changePasswordRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await changePasswordService.ChangePasswordAsync(actingUserId, request, cancellationToken);

        return NoContent();
    }
}
