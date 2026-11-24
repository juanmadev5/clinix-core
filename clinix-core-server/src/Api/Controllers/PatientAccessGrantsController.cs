using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.PatientAccess;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.PatientAccess;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Admin-only management of explicit patient-access grants - who among the institution's
/// medic/special accounts may access a given patient's historia clínica, applicable only in
/// clinic mode; see <see cref="IPatientAccessGrantService"/>. Every future clinical-data endpoint
/// (diagnósticos, recetas, alergias, adjuntos) checks access through
/// <see cref="IPatientAccessGuard"/> instead, not this controller - nobody but admin has a
/// legitimate reason to enumerate who has access, not even the médico asking "do I have access".
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/patients/{patientId:guid}/access-grants")]
[Authorize(Roles = nameof(Role.Admin))]
public sealed class PatientAccessGrantsController(IPatientAccessGrantService patientAccessGrantService) : ControllerBase
{
    /// <summary>
    /// Grants a medic/special account access to a patient's historia clínica. Only applicable in
    /// clinic mode; see <see cref="IPatientAccessGrantService"/>.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(PatientAccessGrantResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<PatientAccessGrantResponse>> Grant(
        Guid patientId,
        [FromBody] GrantPatientAccessRequest request,
        CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await patientAccessGrantService.GrantAccessAsync(patientId, request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.GranteeUserId}", response);
    }

    /// <summary>
    /// Revokes a medic/special account's access to a patient's historia clínica. Only applicable
    /// in clinic mode; see <see cref="IPatientAccessGrantService"/>.
    /// </summary>
    [HttpDelete("{granteeUserId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Revoke(Guid patientId, Guid granteeUserId, CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        await patientAccessGrantService.RevokeAccessAsync(patientId, granteeUserId, actingUserId, actingUserRole, cancellationToken);

        return NoContent();
    }

    /// <summary>
    /// Lists a patient's current access grants, paginated.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<PatientAccessGrantResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<PatientAccessGrantResponse>>> List(
        Guid patientId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await patientAccessGrantService.ListGrantsAsync(patientId, page, pageSize, cancellationToken);

        return Ok(response);
    }
}
