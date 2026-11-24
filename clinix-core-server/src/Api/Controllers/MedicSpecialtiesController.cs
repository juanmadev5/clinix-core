using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.MedicSpecialties;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// The set of institution-defined specialties a médico has enabled, each with its own average
/// consultation duration. The class-level <see cref="AuthorizeAttribute"/> is the coarse
/// authentication-level narrowing (who can ever call an action here); the fine-grained
/// view-vs-configure rule, including the clinic/independent mode derivation, lives in
/// <see cref="IMedicSpecialtyService"/> via <see cref="ClinixCore.Domain.Medics.IMedicAccessGuard"/>.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/medics/{medicId:guid}/specialties")]
[Authorize(Roles = RoleGroups.InstitutionConfiguration)]
public sealed class MedicSpecialtiesController(
    IValidator<ReplaceMedicSpecialtiesRequest> replaceMedicSpecialtiesRequestValidator,
    IMedicSpecialtyService medicSpecialtyService) : ControllerBase
{
    /// <summary>
    /// Replaces the entire set of specialties a médico has enabled. Which acting role may do so
    /// for which médico depends on the current institution mode; see
    /// <see cref="IMedicSpecialtyService"/>.
    /// </summary>
    [HttpPut]
    [ProducesResponseType(typeof(IReadOnlyList<MedicSpecialtyResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<MedicSpecialtyResponse>>> Replace(
        Guid medicId,
        [FromBody] ReplaceMedicSpecialtiesRequest request,
        CancellationToken cancellationToken)
    {
        await replaceMedicSpecialtiesRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await medicSpecialtyService.ReplaceSpecialtiesAsync(medicId, request, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Returns the specialties a médico currently has enabled, paginated, each with its name and
    /// consultation duration. Which acting role may view which médico's specialties is enforced by
    /// <see cref="IMedicSpecialtyService"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<MedicSpecialtyResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<MedicSpecialtyResponse>>> Get(
        Guid medicId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await medicSpecialtyService.GetSpecialtiesAsync(medicId, actingUserId, actingUserRole, page, pageSize, cancellationToken);

        return Ok(response);
    }
}
