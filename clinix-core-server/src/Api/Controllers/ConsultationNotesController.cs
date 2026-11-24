using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.ConsultationNotes;
using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Diagnósticos y notas de consulta - free-text clinical notes recorded against a patient's
/// historia clínica over time, across different consultations. Append-only:
/// there is deliberately no update/delete action in this slice, since a correction is a new note,
/// not an edit of history. The class-level <see cref="AuthorizeAttribute"/> only narrows to the
/// roles <see cref="ClinixCore.Domain.PatientAccess.IPatientAccessGuard"/> could ever grant access
/// to (médico/special); the real, per-patient, mode-aware access decision lives entirely inside
/// <see cref="IConsultationNoteService"/>, not here.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/patients/{patientId:guid}/consultation-notes")]
[Authorize(Roles = RoleGroups.MedicSpecial)]
public sealed class ConsultationNotesController(
    IValidator<CreateConsultationNoteRequest> createConsultationNoteRequestValidator,
    IConsultationNoteService consultationNoteService) : ControllerBase
{
    /// <summary>
    /// Records a new consultation note for a patient. Requires access to the patient's historia
    /// clínica; see <see cref="IConsultationNoteService"/>.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(ConsultationNoteResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ConsultationNoteResponse>> Create(
        Guid patientId,
        [FromBody] CreateConsultationNoteRequest request,
        CancellationToken cancellationToken)
    {
        await createConsultationNoteRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await consultationNoteService.CreateNoteAsync(patientId, request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.ConsultationNoteId}", response);
    }

    /// <summary>
    /// Lists a patient's consultation notes, paginated, most recently created first. Requires
    /// access to the patient's historia clínica; see <see cref="IConsultationNoteService"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<ConsultationNoteResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<ConsultationNoteResponse>>> List(
        Guid patientId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await consultationNoteService.ListNotesAsync(patientId, actingUserId, actingUserRole, page, pageSize, cancellationToken);

        return Ok(response);
    }
}
