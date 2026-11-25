using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Pagination;
using ClinixCore.Application.PatientMedicalBackground;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Alergias y antecedentes relevantes - a patient's persistent medical-background facts, never
/// tied to a particular consultation/turno (unlike diagnósticos/recetas). Never hard-deleted, only
/// deactivated, so a wrong or resolved entry still survives in the clinical audit trail. The
/// class-level <see cref="AuthorizeAttribute"/> only narrows to the roles
/// <see cref="ClinixCore.Domain.PatientAccess.IPatientAccessGuard"/> could ever grant access to
/// (médico/special); the real, per-patient, mode-aware access decision lives entirely inside
/// <see cref="IPatientMedicalBackgroundService"/>, not here.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/patients/{patientId:guid}/medical-background")]
[Authorize(Roles = RoleGroups.MedicSpecial)]
public sealed class PatientMedicalBackgroundController(
    IValidator<CreatePatientMedicalBackgroundEntryRequest> createEntryRequestValidator,
    IPatientMedicalBackgroundService patientMedicalBackgroundService) : ControllerBase
{
    /// <summary>
    /// Records a new allergy/history entry for a patient. Requires access to the patient's
    /// historia clínica; see <see cref="IPatientMedicalBackgroundService"/>.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(PatientMedicalBackgroundEntryResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PatientMedicalBackgroundEntryResponse>> Create(
        Guid patientId,
        [FromBody] CreatePatientMedicalBackgroundEntryRequest request,
        CancellationToken cancellationToken)
    {
        await createEntryRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await patientMedicalBackgroundService.CreateEntryAsync(patientId, request, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.EntryId}", response);
    }

    /// <summary>
    /// Lists a patient's medical-background entries, paginated, most recently created first. Only
    /// active entries unless <paramref name="includeInactive"/> is set - that's the clinically
    /// relevant default for day-to-day use, with the full history available on request. Requires
    /// access to the patient's historia clínica; see <see cref="IPatientMedicalBackgroundService"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<PatientMedicalBackgroundEntryResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<PatientMedicalBackgroundEntryResponse>>> List(
        Guid patientId,
        [FromQuery(Name = "include_inactive")] bool includeInactive = false,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await patientMedicalBackgroundService.ListEntriesAsync(patientId, actingUserId, actingUserRole, includeInactive, page, pageSize, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Marks an existing, not-yet-inactive entry inactive. Requires access to the patient's
    /// historia clínica; see <see cref="IPatientMedicalBackgroundService"/>.
    /// </summary>
    [HttpPut("{entryId:guid}/deactivate")]
    [ProducesResponseType(typeof(PatientMedicalBackgroundEntryResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<PatientMedicalBackgroundEntryResponse>> Deactivate(
        Guid patientId,
        Guid entryId,
        CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await patientMedicalBackgroundService.DeactivateEntryAsync(patientId, entryId, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }
}
