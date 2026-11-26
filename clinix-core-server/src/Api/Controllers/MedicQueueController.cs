using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Appointments;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// A médico's own waiting-room queue action - calling the next patient in. Médico-only: a médico
/// marks when they finish attending (see <see cref="AppointmentsController.Complete"/>) and
/// decides when to call the next one, but never which patient - that strictly follows turno order,
/// enforced by <see cref="IAppointmentService"/>.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/medics/{medicId:guid}/queue")]
[Authorize(Roles = nameof(Role.Medic))]
public sealed class MedicQueueController(IAppointmentService appointmentService) : ControllerBase
{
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
