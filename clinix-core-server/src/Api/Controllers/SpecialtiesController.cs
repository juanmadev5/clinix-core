using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Api.RateLimiting;
using ClinixCore.Application.Pagination;
using ClinixCore.Application.Specialties;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Institution-defined specialty creation and listing. The class-level <see cref="AuthorizeAttribute"/>
/// is the union of every role that can ever call an action here; <see cref="Create"/> narrows
/// further via its own attribute to the roles that could ever be allowed to create one (ASP.NET
/// Core combines multiple <see cref="AuthorizeAttribute"/>s on the same request as a logical AND,
/// so stacking a narrower one on the action restricts it without affecting other actions). The
/// fine-grained, institution-mode-derived rule for creation is enforced by
/// <see cref="ISpecialtyService"/>, mirroring how UsersController is structured.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/specialties")]
[Authorize(Roles = RoleGroups.SpecialtyVisibility)]
public sealed class SpecialtiesController(
    IValidator<CreateSpecialtyRequest> createSpecialtyRequestValidator,
    ISpecialtyService specialtyService) : ControllerBase
{
    /// <summary>
    /// Creates a new institution-defined specialty. Which acting role is actually allowed depends
    /// on the current institution mode; see <see cref="ISpecialtyService"/>.
    /// </summary>
    [HttpPost]
    [Authorize(Roles = RoleGroups.InstitutionConfiguration)]
    // Deliberately reuses the same 10-requests/minute-per-IP budget built for unauthenticated
    // credential guessing (login/account creation), not a reflexive copy-paste: creating a
    // specialty is authenticated and low-abuse-risk, and defining specialties is a one-time setup
    // activity rather than a high-frequency one, so 10/min is generous enough even for a clinic
    // defining several specialties in one onboarding sitting from a shared office IP.
    [EnableRateLimiting(RateLimitPolicyNames.SpecialtyCreation)]
    [ProducesResponseType(typeof(SpecialtyResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<SpecialtyResponse>> Create(
        [FromBody] CreateSpecialtyRequest request,
        CancellationToken cancellationToken)
    {
        await createSpecialtyRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await specialtyService.CreateSpecialtyAsync(request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.SpecialtyId}", response);
    }

    /// <summary>
    /// Lists institution-defined specialties, paginated.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<SpecialtyResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<SpecialtyResponse>>> List(
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await specialtyService.ListSpecialtiesAsync(page, pageSize, cancellationToken);
        return Ok(response);
    }
}
