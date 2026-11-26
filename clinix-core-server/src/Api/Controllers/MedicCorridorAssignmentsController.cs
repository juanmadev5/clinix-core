using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.MedicCorridorAssignments;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Médico↔pasillo assignment - `display` is the only role that may ever perform this assignment.
/// A médico is only eligible once admin has assigned them a non-null consulting room number (see
/// <see cref="ClinixCore.Application.Medics.IMedicConsultingRoomNumberService"/>); see
/// <see cref="IMedicCorridorAssignmentService"/> for the exact eligibility check.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/corridors/{corridorId:guid}/medic-assignments")]
[Authorize(Roles = nameof(Role.Display))]
public sealed class MedicCorridorAssignmentsController(IMedicCorridorAssignmentService medicCorridorAssignmentService) : ControllerBase
{
    /// <summary>
    /// Assigns a médico to the given corridor. A médico already assigned elsewhere has that prior
    /// assignment silently replaced - see <see cref="IMedicCorridorAssignmentService"/>.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(MedicCorridorAssignmentResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MedicCorridorAssignmentResponse>> Create(
        Guid corridorId,
        [FromBody] CreateMedicCorridorAssignmentRequest request,
        CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await medicCorridorAssignmentService.AssignMedicAsync(
            corridorId, request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.AssignmentId}", response);
    }

    /// <summary>
    /// Lists médicos currently assigned to the given corridor, paginated.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<MedicCorridorAssignmentResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<MedicCorridorAssignmentResponse>>> List(
        Guid corridorId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await medicCorridorAssignmentService.ListAssignmentsAsync(corridorId, page, pageSize, cancellationToken);
        return Ok(response);
    }
}
