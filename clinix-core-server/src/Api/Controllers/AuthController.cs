using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Api.Authorization;
using ClinixCore.Api.Auth;
using ClinixCore.Api.RateLimiting;
using ClinixCore.Application.Auth;
using ClinixCore.Domain.Auth;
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
    IRefreshTokenService refreshTokenService,
    IValidator<ChangePasswordRequest> changePasswordRequestValidator,
    IChangePasswordService changePasswordService) : ControllerBase
{
    /// <summary>
    /// Authenticates a user with an email and password, issues a JWT access token in the response
    /// body, and starts a refresh-token session carried in an httpOnly cookie.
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
        var result = await authenticationService.LoginAsync(request, cancellationToken);
        RefreshTokenCookie.Append(Response, result.RefreshToken, result.RefreshTokenExpiresAt);
        return Ok(new LoginResponse(result.AccessToken, result.MustChangePassword));
    }

    /// <summary>
    /// Mints a fresh access token from the refresh-token cookie, rotating it to a new one in the
    /// same response. Deliberately <see cref="AllowAnonymousAttribute"/>: the whole point of this
    /// endpoint is to work with an access token that has already expired, so it can't require one
    /// via the normal JWT-bearer pipeline - the cookie alone is this request's credential.
    /// </summary>
    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicyNames.Refresh)]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<LoginResponse>> Refresh(CancellationToken cancellationToken)
    {
        var presentedRefreshToken = GetPresentedRefreshTokenOrThrow();
        var result = await refreshTokenService.RefreshAsync(presentedRefreshToken, cancellationToken);
        RefreshTokenCookie.Append(Response, result.RefreshToken, result.RefreshTokenExpiresAt);
        return Ok(new LoginResponse(result.AccessToken, result.MustChangePassword));
    }

    /// <summary>
    /// Ends the refresh-token session carried in the cookie and clears it. Deliberately
    /// <see cref="AllowAnonymousAttribute"/> so it keeps working whether or not the caller's
    /// access token has already expired - the cookie's mere presence is this request's only real
    /// precondition, not a still-valid bearer token.
    /// </summary>
    [HttpPost("logout")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicyNames.Refresh)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        var presentedRefreshToken = GetPresentedRefreshTokenOrThrow();
        await refreshTokenService.LogoutAsync(presentedRefreshToken, cancellationToken);
        RefreshTokenCookie.Delete(Response);
        return NoContent();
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

    private string GetPresentedRefreshTokenOrThrow()
    {
        var presentedRefreshToken = Request.Cookies[RefreshTokenCookie.Name];
        if (string.IsNullOrEmpty(presentedRefreshToken))
        {
            throw new RefreshTokenInvalidException();
        }

        return presentedRefreshToken;
    }
}
