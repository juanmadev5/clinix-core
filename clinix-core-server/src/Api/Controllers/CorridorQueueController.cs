using Asp.Versioning;
using ClinixCore.Application.Queue;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Plain-REST read of a corridor's current waiting-room state - the initial/catch-up snapshot for
/// a client that hasn't joined the corridor's real-time SignalR group yet (see
/// ClinixCore.Api.Hubs.CorridorQueueHub), or just loaded the page. See
/// <see cref="RoleGroups.QueueVisibility"/> for which roles may read it and why.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/corridors/{corridorId:guid}/queue")]
[Authorize(Roles = RoleGroups.QueueVisibility)]
public sealed class CorridorQueueController(ICorridorQueueService corridorQueueService) : ControllerBase
{
    /// <summary>
    /// Returns the corridor's current state: every assigned médico's consulting room number, who
    /// they're currently attending (if anyone), and their remaining waiting queue in turno order.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(CorridorQueueResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CorridorQueueResponse>> Get(Guid corridorId, CancellationToken cancellationToken)
    {
        var response = await corridorQueueService.GetQueueAsync(corridorId, cancellationToken);
        return Ok(response);
    }
}
