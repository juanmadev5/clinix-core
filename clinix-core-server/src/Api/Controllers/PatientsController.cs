using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Pagination;
using ClinixCore.Application.Patients;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Basic patient registration, listing/search, and lookup by id - identification only (full name, date of birth,
/// phone); the full historia clínica (diagnoses, prescriptions, allergies, attachments) is a
/// separate, later feature. Which roles may call this at all is a flat, institution-mode-
/// independent list, fully enforced by the class-level <see cref="AuthorizeAttribute"/>: reception
/// registers patients in the clinic case, and medic/special do it in the independent case, where no
/// reception account can ever exist. There is no finer-grained,
/// resource-specific rule like MedicAccessGuard's, so no service-level permission exception is
/// needed here.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/patients")]
[Authorize(Roles = RoleGroups.ReceptionMedicSpecial)]
public sealed class PatientsController(
    IValidator<CreatePatientRequest> createPatientRequestValidator,
    IValidator<PatientListQuery> patientListQueryValidator,
    IPatientService patientService) : ControllerBase
{
    /// <summary>
    /// Registers a new patient's basic identification.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(PatientResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<PatientResponse>> Create(
        [FromBody] CreatePatientRequest request,
        CancellationToken cancellationToken)
    {
        await createPatientRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await patientService.RegisterPatientAsync(request, actingUserId, actingUserRole, cancellationToken);

        return CreatedAtAction(nameof(GetById), new { patientId = response.PatientId }, response);
    }

    /// <summary>
    /// Lists registered patients, paginated, most recently registered first. <paramref name="search"/>,
    /// when given, narrows to patients whose full name or document id contains it
    /// (case-insensitively, after trimming).
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<PatientResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResponse<PatientResponse>>> List(
        [FromQuery(Name = "search")] string? search = null,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        await patientListQueryValidator.ValidateAndThrowAsync(new PatientListQuery(search), cancellationToken);

        var response = await patientService.ListPatientsAsync(search, page, pageSize, cancellationToken);
        return Ok(response);
    }

    /// <summary>
    /// Returns one registered patient's identification, in the same shape as a list item.
    /// </summary>
    [HttpGet("{patientId:guid}")]
    [ProducesResponseType(typeof(PatientResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PatientResponse>> GetById(Guid patientId, CancellationToken cancellationToken)
    {
        var response = await patientService.GetPatientAsync(patientId, cancellationToken);
        return Ok(response);
    }
}
