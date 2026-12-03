using Asp.Versioning;
using ClinixCore.Application.MedicCorridorAssignments;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// The médicos `display` may pick from when assigning one to a corridor - display's only way to
/// list médicos at all. Kept separate from MedicCorridorAssignmentsController, whose routes are
/// scoped under one corridor, while this list spans every corridor (each médico carries their
/// current one, if any).
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/medics/corridor-eligible")]
[Authorize(Roles = nameof(Role.Display))]
public sealed class CorridorEligibleMedicsController(IMedicCorridorAssignmentService medicCorridorAssignmentService) : ControllerBase
{
    /// <summary>
    /// Lists active médicos with a consulting room number assigned, paginated, alphabetically by
    /// last/first name, each with their current corridor assignment if any.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<CorridorEligibleMedicResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<CorridorEligibleMedicResponse>>> List(
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await medicCorridorAssignmentService.ListEligibleMedicsAsync(page, pageSize, cancellationToken);
        return Ok(response);
    }
}
