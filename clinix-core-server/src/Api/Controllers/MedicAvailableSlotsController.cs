using Asp.Versioning;
using ClinixCore.Application.Appointments;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// A médico's available appointment slots for one specialty/date, as calculated from that
/// médico's schedule, their enabled consultation duration for the specialty, and their
/// already-booked appointments on that date. Kept as its own controller (rather than an action on
/// MedicSchedulesController or SpecialtiesController) so its role list (reception/medic/special)
/// doesn't widen either of those controllers' own, narrower class-level <see cref="AuthorizeAttribute"/>.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/medics/{medicId:guid}/available-slots")]
[Authorize(Roles = RoleGroups.ReceptionMedicSpecial)]
public sealed class MedicAvailableSlotsController(
    IValidator<AvailableSlotsQuery> availableSlotsQueryValidator,
    IAppointmentService appointmentService) : ControllerBase
{
    /// <summary>
    /// Lists a médico's available start times for one specialty/date, paginated.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<TimeOnly>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<TimeOnly>>> Get(
        Guid medicId,
        [FromQuery(Name = "specialty_id")] Guid specialtyId,
        [FromQuery(Name = "date")] DateOnly date,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        await availableSlotsQueryValidator.ValidateAndThrowAsync(new AvailableSlotsQuery(specialtyId, date), cancellationToken);

        var response = await appointmentService.GetAvailableSlotsAsync(medicId, specialtyId, date, page, pageSize, cancellationToken);

        return Ok(response);
    }
}
