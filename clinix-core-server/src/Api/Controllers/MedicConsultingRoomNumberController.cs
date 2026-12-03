using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Medics;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// A médico's own consulting room number, assigned independently of the display-managed
/// pasillo/consulting-room catalog. The class-level <see cref="AuthorizeAttribute"/> is the
/// coarse authentication-level narrowing; the fine-grained view-vs-configure rule, including the
/// clinic/independent mode derivation, lives in <see cref="IMedicConsultingRoomNumberService"/>
/// via <see cref="ClinixCore.Domain.Medics.IMedicAccessGuard"/>, mirroring
/// MedicSchedulesController.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/medics/{medicId:guid}/consulting-room-number")]
[Authorize(Roles = RoleGroups.InstitutionConfiguration)]
public sealed class MedicConsultingRoomNumberController(
    IValidator<AssignConsultingRoomNumberRequest> assignConsultingRoomNumberRequestValidator,
    IMedicConsultingRoomNumberService medicConsultingRoomNumberService) : ControllerBase
{
    /// <summary>
    /// Assigns or clears (via a null body value) a médico's consulting room number. Which acting
    /// role may do so for which médico depends on the current institution mode; see
    /// <see cref="IMedicConsultingRoomNumberService"/>.
    /// </summary>
    [HttpPut]
    [ProducesResponseType(typeof(MedicConsultingRoomNumberResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MedicConsultingRoomNumberResponse>> Assign(
        Guid medicId,
        [FromBody] AssignConsultingRoomNumberRequest request,
        CancellationToken cancellationToken)
    {
        await assignConsultingRoomNumberRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await medicConsultingRoomNumberService.AssignConsultingRoomNumberAsync(
            medicId, request, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Returns a médico's current consulting room number (null if unassigned). Which acting role
    /// may view which médico's number is enforced by <see cref="IMedicConsultingRoomNumberService"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(MedicConsultingRoomNumberResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MedicConsultingRoomNumberResponse>> Get(Guid medicId, CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await medicConsultingRoomNumberService.GetConsultingRoomNumberAsync(
            medicId, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }
}
