using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Api.RateLimiting;
using ClinixCore.Application.Pagination;
using ClinixCore.Application.Users;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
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
[Authorize(Roles = RoleGroups.UserAccountManagement)]
public sealed class UsersController(
    IValidator<CreateUserRequest> createUserRequestValidator,
    IUserCreationService userCreationService,
    IUserDeactivationService userDeactivationService,
    IPasswordResetService passwordResetService,
    IUserListingService userListingService) : ControllerBase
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

    /// <summary>
    /// Lists user accounts, paginated and scoped to exactly what the acting role is allowed to
    /// see - a privacy-driven restriction, not just a permission check: admin sees every account;
    /// sys_admin sees only accounts it itself created; medic sees only the special accounts it
    /// itself created. See <see cref="IUserListingService"/> for the exact rule.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<UserListItemResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<UserListItemResponse>>> List(
        [FromQuery(Name = "role")] Role? role = null,
        [FromQuery(Name = "is_active")] bool? isActive = null,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await userListingService.ListUsersAsync(
            actingUserId, actingUserRole, role, isActive, page, pageSize, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Deactivates an existing, not-yet-deactivated account - e.g. when the person leaves the
    /// institution. Never deletes the row, so its history (who it created, who created it)
    /// survives for audit purposes. Which acting role may deactivate which target role follows the
    /// same hierarchy as account creation; see <see cref="IUserDeactivationService"/>.
    /// Self-deactivation is never allowed. When the acting user is an Admin deactivating another
    /// Admin, the body must carry a correct <c>current_password</c> for the acting account - see
    /// <see cref="IUserDeactivationService"/>; the body is otherwise unused and may be omitted.
    /// </summary>
    [HttpPut("{userId:guid}/deactivate")]
    [EnableRateLimiting(RateLimitPolicyNames.UserCreation)]
    [ProducesResponseType(typeof(UserAccountStatusResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<UserAccountStatusResponse>> Deactivate(
        Guid userId,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] UserAccountActionRequest? request,
        CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await userDeactivationService.DeactivateUserAsync(
            userId, actingUserId, actingUserRole, request?.CurrentPassword, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Reverses a deactivation - e.g. to undo a mistake, since there's otherwise no recovery path
    /// for a wrongly-deactivated account. Same permission rule and self-action restriction as
    /// <see cref="Deactivate"/>; see <see cref="IUserDeactivationService"/>. Same admin-on-admin
    /// step-up requirement as <see cref="Deactivate"/>.
    /// </summary>
    [HttpPut("{userId:guid}/reactivate")]
    [EnableRateLimiting(RateLimitPolicyNames.UserCreation)]
    [ProducesResponseType(typeof(UserAccountStatusResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<UserAccountStatusResponse>> Reactivate(
        Guid userId,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] UserAccountActionRequest? request,
        CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await userDeactivationService.ReactivateUserAsync(
            userId, actingUserId, actingUserRole, request?.CurrentPassword, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Resets an existing account's password to a fixed, documented value and flags it as
    /// requiring a real change before it can do anything else. Doubles as "unlock": calling this again on
    /// an account that's already pending a change simply re-runs the same reset, which is the
    /// intended recovery path - there's no separate unlock endpoint and no conflict error for it.
    /// Which acting role may reset which target role's password follows the same hierarchy as
    /// account creation/deactivation; see <see cref="IPasswordResetService"/>. Self-reset is never
    /// allowed. Same admin-on-admin step-up requirement as <see cref="Deactivate"/>.
    /// </summary>
    [HttpPut("{userId:guid}/reset-password")]
    [EnableRateLimiting(RateLimitPolicyNames.UserCreation)]
    [ProducesResponseType(typeof(PasswordResetResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<PasswordResetResponse>> ResetPassword(
        Guid userId,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] UserAccountActionRequest? request,
        CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await passwordResetService.ResetPasswordAsync(
            userId, actingUserId, actingUserRole, request?.CurrentPassword, cancellationToken);

        return Ok(response);
    }
}
