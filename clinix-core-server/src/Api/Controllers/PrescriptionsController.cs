using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Pagination;
using ClinixCore.Application.Prescriptions;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Recetas/prescripciones médicas - one medication (name, dosage, duration) per record, recorded
/// against a patient's historia clínica over time, across different consultations. Append-only:
/// there is deliberately no update/delete action in this slice, since a correction is a new
/// prescription, not an edit of history. The class-level <see cref="AuthorizeAttribute"/> only
/// narrows to the roles <see cref="ClinixCore.Domain.PatientAccess.IPatientAccessGuard"/> could
/// ever grant access to (médico/special); the real, per-patient, mode-aware access decision lives
/// entirely inside <see cref="IPrescriptionService"/>, not here.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/patients/{patientId:guid}/prescriptions")]
[Authorize(Roles = RoleGroups.MedicSpecial)]
public sealed class PrescriptionsController(
    IValidator<CreatePrescriptionRequest> createPrescriptionRequestValidator,
    IPrescriptionService prescriptionService) : ControllerBase
{
    /// <summary>
    /// Records a new prescription for a patient. Requires access to the patient's historia
    /// clínica; see <see cref="IPrescriptionService"/>.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(PrescriptionResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PrescriptionResponse>> Create(
        Guid patientId,
        [FromBody] CreatePrescriptionRequest request,
        CancellationToken cancellationToken)
    {
        await createPrescriptionRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await prescriptionService.CreatePrescriptionAsync(patientId, request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.PrescriptionId}", response);
    }

    /// <summary>
    /// Lists a patient's prescriptions, paginated, most recently created first. Requires access to
    /// the patient's historia clínica; see <see cref="IPrescriptionService"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<PrescriptionResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<PrescriptionResponse>>> List(
        Guid patientId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await prescriptionService.ListPrescriptionsAsync(patientId, actingUserId, actingUserRole, page, pageSize, cancellationToken);

        return Ok(response);
    }
}
