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
/// Corridor ("pasillo") registration and listing - the first step of `display`'s waiting-room
/// signage catalog. `display` is the only role that may ever call an action here, flat and not
/// institution-mode-derived.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/corridors")]
[Authorize(Roles = nameof(Role.Display))]
public sealed class CorridorsController(
    IValidator<CreateCorridorRequest> createCorridorRequestValidator,
    ICorridorService corridorService) : ControllerBase
{
    /// <summary>
    /// Registers a new corridor.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(CorridorResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<CorridorResponse>> Create(
        [FromBody] CreateCorridorRequest request,
        CancellationToken cancellationToken)
    {
        await createCorridorRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await corridorService.CreateCorridorAsync(request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.CorridorId}", response);
    }

    /// <summary>
    /// Lists corridors, paginated.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<CorridorResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<CorridorResponse>>> List(
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await corridorService.ListCorridorsAsync(page, pageSize, cancellationToken);
        return Ok(response);
    }
}
