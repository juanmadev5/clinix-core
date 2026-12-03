using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Api.ModelBinding;
using ClinixCore.Application.Appointments;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Turnos: booking, listing, cancelling, rescheduling, and completing appointments. The
/// class-level <see cref="AuthorizeAttribute"/> is the coarse authentication-level narrowing (who
/// can ever call an action here); the fine-grained, institution-mode-derived rule for
/// create/cancel/reschedule lives in <see cref="IAppointmentService"/> via
/// <see cref="ClinixCore.Domain.Appointments.IAppointmentAccessGuard"/>. Listing's own role-scoped
/// visibility (reception sees any médico's, medic/special only their own) is enforced inside
/// <see cref="IAppointmentService"/> too, not here. <see cref="Complete"/> narrows further still,
/// to médico-only and self-only - see its own remarks; calling the next patient in lives on the
/// médico's own queue resource instead, see ClinixCore.Api.Controllers.MedicQueueController.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/appointments")]
[Authorize(Roles = RoleGroups.ReceptionMedicSpecial)]
public sealed class AppointmentsController(
    IValidator<CreateAppointmentRequest> createAppointmentRequestValidator,
    IValidator<RescheduleAppointmentRequest> rescheduleAppointmentRequestValidator,
    IAppointmentService appointmentService) : ControllerBase
{
    /// <summary>
    /// Books a new appointment for an existing patient, against one of the médico's actually
    /// calculated slots for the requested specialty/date. Which acting role may do so depends on
    /// the current institution mode; see <see cref="IAppointmentService"/>.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(AppointmentResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AppointmentResponse>> Create([FromBody] CreateAppointmentRequest request, CancellationToken cancellationToken)
    {
        await createAppointmentRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await appointmentService.CreateAppointmentAsync(request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.AppointmentId}", response);
    }

    /// <summary>
    /// Lists appointments, paginated. Ordered by date then start time, earliest first, whenever
    /// <paramref name="from"/> or <paramref name="to"/> is given (an agenda read); otherwise most
    /// recently created first. Which médico(s) a caller may filter by (or is restricted to) is
    /// enforced by <see cref="IAppointmentService"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<AppointmentResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<AppointmentResponse>>> List(
        [FromQuery(Name = "medic_id")] Guid? medicId = null,
        [FromQuery(Name = "patient_id")] Guid? patientId = null,
        [FromQueryWireFormatEnum(Name = "status")] AppointmentStatus? status = null,
        [FromQuery(Name = "from")] DateOnly? from = null,
        [FromQuery(Name = "to")] DateOnly? to = null,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var request = new AppointmentListRequest(medicId, patientId, status, from, to);
        var response = await appointmentService.ListAppointmentsAsync(request, actingUserId, actingUserRole, page, pageSize, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Cancels an existing, not-yet-cancelled appointment. Which acting role may do so depends on
    /// the current institution mode; see <see cref="IAppointmentService"/>.
    /// </summary>
    [HttpPut("{id:guid}/cancel")]
    [ProducesResponseType(typeof(AppointmentResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AppointmentResponse>> Cancel(Guid id, CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await appointmentService.CancelAppointmentAsync(id, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Moves an existing, not-yet-cancelled appointment to a new date/time, re-validating the new
    /// slot exactly as booking does. Which acting role may do so depends on the current institution
    /// mode; see <see cref="IAppointmentService"/>.
    /// </summary>
    [HttpPut("{id:guid}/reschedule")]
    [ProducesResponseType(typeof(AppointmentResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AppointmentResponse>> Reschedule(
        Guid id,
        [FromBody] RescheduleAppointmentRequest request,
        CancellationToken cancellationToken)
    {
        await rescheduleAppointmentRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await appointmentService.RescheduleAppointmentAsync(id, request, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Marks an in-progress appointment as completed - médico-only, and only the médico on the
    /// appointment may do so; see <see cref="IAppointmentService"/>.
    /// </summary>
    [HttpPost("{id:guid}/complete")]
    [Authorize(Roles = nameof(Role.Medic))]
    [ProducesResponseType(typeof(AppointmentResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AppointmentResponse>> Complete(Guid id, CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await appointmentService.CompleteAppointmentAsync(id, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }
}
