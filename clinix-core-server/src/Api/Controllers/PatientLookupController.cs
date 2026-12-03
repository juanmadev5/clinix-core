using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Api.RateLimiting;
using ClinixCore.Application.Patients;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Admin-only, exact-match patient lookup by document id - the minimal-exposure way admin
/// resolves the patient whose historia clínica access it's about to grant, without ever being able
/// to list or browse the patient registry (see <see cref="PatientsController"/>, which admin can
/// never call). Kept as its own controller because ASP.NET Core ANDs a class-level and an
/// action-level <see cref="AuthorizeAttribute"/>, so an Admin-only action could never live under
/// PatientsController's reception/medic/special class-level attribute.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/patients/lookup")]
[Authorize(Roles = nameof(Role.Admin))]
public sealed class PatientLookupController(
    IValidator<PatientLookupRequest> patientLookupRequestValidator,
    IPatientLookupService patientLookupService) : ControllerBase
{
    /// <summary>
    /// Finds the patient whose document id matches exactly (case-insensitively), returning only
    /// their id and full name. A POST with the document id in the body rather than a GET with it in
    /// the query string, so the identifier never lands in reverse-proxy access logs or browser
    /// history the way a URL does.
    /// </summary>
    [HttpPost]
    // Each call confirms whether a given document id belongs to a registered patient, so an
    // unthrottled caller could enumerate the registry by guessing ids - the same 10/min-per-IP
    // budget as the credential-guessing policies, under its own counter. Generous for a real
    // admin resolving one patient at a time before granting access.
    [EnableRateLimiting(RateLimitPolicyNames.PatientLookup)]
    [ProducesResponseType(typeof(PatientLookupResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<PatientLookupResponse>> LookUp(
        [FromBody] PatientLookupRequest request,
        CancellationToken cancellationToken)
    {
        await patientLookupRequestValidator.ValidateAndThrowAsync(request, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        // request.DocumentId is guaranteed non-null here - PatientLookupRequestValidator already
        // rejected a missing/empty value.
        var response = await patientLookupService.LookUpByDocumentIdAsync(request.DocumentId!, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }
}
