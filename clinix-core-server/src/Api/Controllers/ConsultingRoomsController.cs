using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Corridors;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Consulting room ("consultorio") registration and listing within a given corridor -
/// `display`-only, same coarse narrowing as <see cref="CorridorsController"/>.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/corridors/{corridorId:guid}/consulting-rooms")]
[Authorize(Roles = nameof(Role.Display))]
public sealed class ConsultingRoomsController(
    IValidator<CreateConsultingRoomRequest> createConsultingRoomRequestValidator,
    IConsultingRoomService consultingRoomService) : ControllerBase
{
    /// <summary>
    /// Registers a new consulting room within the given corridor. The requested number must not
    /// already belong to a consulting room anywhere in the institution; see
    /// <see cref="IConsultingRoomService"/>.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(ConsultingRoomResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConsultingRoomResponse>> Create(
        Guid corridorId,
        [FromBody] CreateConsultingRoomRequest request,
        CancellationToken cancellationToken)
    {
        await createConsultingRoomRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await consultingRoomService.CreateConsultingRoomAsync(corridorId, request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.ConsultingRoomId}", response);
    }

    /// <summary>
    /// Lists a corridor's consulting rooms, paginated.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<ConsultingRoomResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<ConsultingRoomResponse>>> List(
        Guid corridorId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await consultingRoomService.ListConsultingRoomsAsync(corridorId, page, pageSize, cancellationToken);
        return Ok(response);
    }
}
