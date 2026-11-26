using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Medics;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// A médico's own consultorio number, assigned independently of the display-managed
/// pasillo/consultorio catalog. The class-level <see cref="AuthorizeAttribute"/> is the coarse
/// authentication-level narrowing; the fine-grained view-vs-configure rule, including the
/// clinic/independent mode derivation, lives in <see cref="IMedicConsultorioNumberService"/> via
/// <see cref="ClinixCore.Domain.Medics.IMedicAccessGuard"/>, mirroring MedicSchedulesController.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/medics/{medicId:guid}/consultorio-number")]
[Authorize(Roles = RoleGroups.InstitutionConfiguration)]
public sealed class MedicConsultorioNumberController(
    IValidator<AssignConsultorioNumberRequest> assignConsultorioNumberRequestValidator,
    IMedicConsultorioNumberService medicConsultorioNumberService) : ControllerBase
{
    /// <summary>
    /// Assigns or clears (via a null body value) a médico's consultorio number. Which acting role
    /// may do so for which médico depends on the current institution mode; see
    /// <see cref="IMedicConsultorioNumberService"/>.
    /// </summary>
    [HttpPut]
    [ProducesResponseType(typeof(MedicConsultorioNumberResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MedicConsultorioNumberResponse>> Assign(
        Guid medicId,
        [FromBody] AssignConsultorioNumberRequest request,
        CancellationToken cancellationToken)
    {
        await assignConsultorioNumberRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await medicConsultorioNumberService.AssignConsultorioNumberAsync(
            medicId, request, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }
}
