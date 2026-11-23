using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Api.RateLimiting;
using ClinixCore.Application.Users;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Account creation endpoint. The <see cref="AuthorizeAttribute"/> roles below are only the coarse
/// authentication-level narrowing (who can ever call this endpoint); the fine-grained rule of
/// which acting role may create which requested role lives in <see cref="IUserCreationService"/>,
/// mirroring how AuthController is structured.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/users")]
[Authorize(Roles = "SysAdmin,Admin,Medic")]
public sealed class UsersController(
    IValidator<CreateUserRequest> createUserRequestValidator,
    IUserCreationService userCreationService) : ControllerBase
{
    /// <summary>
    /// Creates a new user account. Which requested role is actually allowed depends on the acting
    /// user's own role; see <see cref="IUserCreationService"/> for the hierarchy.
    /// </summary>
    [HttpPost]
    [EnableRateLimiting(RateLimitPolicyNames.UserCreation)]
    [ProducesResponseType(typeof(CreateUserResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<CreateUserResponse>> Create(
        [FromBody] CreateUserRequest request,
        CancellationToken cancellationToken)
    {
        await createUserRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await userCreationService.CreateUserAsync(request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.UserId}", response);
    }
}
