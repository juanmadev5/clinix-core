using Asp.Versioning;
using ClinixCore.Application.Appointments;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Médicos that have a given specialty enabled - the first step of the clinic booking flow
/// (reception picks a specialty, then a médico from this list, then one of that médico's
/// available slots). Kept as its own controller (rather than an action on SpecialtiesController)
/// so its role list (reception/medic/special) doesn't widen SpecialtiesController's own, narrower
/// class-level <see cref="AuthorizeAttribute"/>.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/specialties/{specialtyId:guid}/medics")]
[Authorize(Roles = RoleGroups.ReceptionMedicSpecial)]
public sealed class SpecialtyMedicsController(IAppointmentService appointmentService) : ControllerBase
{
    /// <summary>
    /// Lists médicos that have the given specialty enabled, paginated.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<MedicSummaryResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<MedicSummaryResponse>>> Get(
        Guid specialtyId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var response = await appointmentService.ListMedicsBySpecialtyAsync(specialtyId, page, pageSize, cancellationToken);
        return Ok(response);
    }
}
