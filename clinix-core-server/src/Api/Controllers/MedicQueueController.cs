using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Appointments;
using ClinixCore.Application.Queue;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// A médico's own waiting-room queue - reading its current state and calling the next patient in.
/// Médico-only: a médico marks when they finish attending (see
/// <see cref="AppointmentsController.Complete"/>) and decides when to call the next one, but never
/// which patient - that strictly follows turno order, enforced by <see cref="IAppointmentService"/>.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/medics/{medicId:guid}/queue")]
[Authorize(Roles = nameof(Role.Medic))]
public sealed class MedicQueueController(
    IAppointmentService appointmentService,
    IMedicQueueService medicQueueService) : ControllerBase
{
    /// <summary>
    /// Returns the médico's own current state for today: who they're attending (if anyone) and
    /// their remaining waiting queue in strict turno order, with patient names - whether or not
    /// they're assigned to a corridor or have a consulting room number. The acting médico must
    /// equal <paramref name="medicId"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(MedicQueueResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MedicQueueResponse>> Get(Guid medicId, CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var response = await medicQueueService.GetOwnQueueAsync(medicId, actingUserId, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Calls the médico's own next waiting patient in, strictly following turno order. The acting
    /// médico must equal <paramref name="medicId"/> - a médico may only call for their own queue.
    /// </summary>
    [HttpPost("call-next")]
    [ProducesResponseType(typeof(AppointmentResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AppointmentResponse>> CallNext(Guid medicId, CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await appointmentService.CallNextPatientAsync(medicId, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }
}
