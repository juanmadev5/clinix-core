using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.MedicSchedules;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// A médico's weekly schedule (days/hours of attendance). The class-level
/// <see cref="AuthorizeAttribute"/> is the coarse authentication-level narrowing (who can ever
/// call an action here); the fine-grained view-vs-configure rule, including the clinic/independent
/// mode derivation, lives in <see cref="IMedicScheduleService"/> via
/// <see cref="ClinixCore.Domain.Medics.IMedicAccessGuard"/>.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/medics/{medicId:guid}/schedule")]
[Authorize(Roles = RoleGroups.InstitutionConfiguration)]
public sealed class MedicSchedulesController(
    IValidator<ReplaceMedicScheduleRequest> replaceMedicScheduleRequestValidator,
    IMedicScheduleService medicScheduleService) : ControllerBase
{
    /// <summary>
    /// Replaces a médico's entire weekly schedule. Which acting role may do so for which médico
    /// depends on the current institution mode; see <see cref="IMedicScheduleService"/>.
    /// </summary>
    [HttpPut]
    [ProducesResponseType(typeof(IReadOnlyList<MedicScheduleBlockResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<MedicScheduleBlockResponse>>> Replace(
        Guid medicId,
        [FromBody] ReplaceMedicScheduleRequest request,
        CancellationToken cancellationToken)
    {
        await replaceMedicScheduleRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await medicScheduleService.ReplaceScheduleAsync(medicId, request, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Returns a médico's current weekly schedule, paginated. Which acting role may view which
    /// médico's schedule is enforced by <see cref="IMedicScheduleService"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<MedicScheduleBlockResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<MedicScheduleBlockResponse>>> Get(
        Guid medicId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await medicScheduleService.GetScheduleAsync(medicId, actingUserId, actingUserRole, page, pageSize, cancellationToken);

        return Ok(response);
    }
}
