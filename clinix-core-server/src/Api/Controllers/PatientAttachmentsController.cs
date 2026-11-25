using System.Security.Claims;
using Asp.Versioning;
using ClinixCore.Application.Pagination;
using ClinixCore.Application.PatientAttachments;
using ClinixCore.Domain;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinixCore.Api.Controllers;

/// <summary>
/// Adjuntos de estudios médicos (análisis de laboratorio, imágenes, etc.) - the last slice of
/// `docs/PROJECT.md` §3 (historia clínica). Append-only, the same precedent consultation notes/
/// prescriptions already settled - there is no update/delete action. The class-level
/// <see cref="AuthorizeAttribute"/> only narrows to the roles
/// <see cref="ClinixCore.Domain.PatientAccess.IPatientAccessGuard"/> could ever grant access to
/// (médico/special); the real, per-patient, mode-aware access decision lives entirely inside
/// <see cref="IPatientAttachmentService"/>, not here.
/// </summary>
[ApiController]
[ApiVersion(ApiVersions.V1)]
[Route("api/v{version:apiVersion}/patients/{patientId:guid}/attachments")]
[Authorize(Roles = RoleGroups.MedicSpecial)]
public sealed class PatientAttachmentsController(
    IValidator<UploadPatientAttachmentRequest> uploadAttachmentRequestValidator,
    IPatientAttachmentService patientAttachmentService) : ControllerBase
{
    /// <summary>
    /// Uploads a new attachment for a patient. Requires access to the patient's historia clínica;
    /// see <see cref="IPatientAttachmentService"/>.
    /// </summary>
    [HttpPost]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(PatientAttachmentResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PatientAttachmentResponse>> Upload(
        Guid patientId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        var uploadRequest = new UploadPatientAttachmentRequest(file.FileName, file.ContentType, file.Length);
        await uploadAttachmentRequestValidator.ValidateAndThrowAsync(uploadRequest, cancellationToken);

        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        using var content = file.OpenReadStream();
        var response = await patientAttachmentService.UploadAttachmentAsync(patientId, uploadRequest, content, actingUserId, actingUserRole, cancellationToken);

        return Created($"{Request.Path}/{response.AttachmentId}", response);
    }

    /// <summary>
    /// Lists a patient's attachments, paginated, most recently created first. Requires access to
    /// the patient's historia clínica; see <see cref="IPatientAttachmentService"/>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<PatientAttachmentResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<PatientAttachmentResponse>>> List(
        Guid patientId,
        [FromQuery(Name = "page")] int page = 1,
        [FromQuery(Name = "page_size")] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await patientAttachmentService.ListAttachmentsAsync(patientId, actingUserId, actingUserRole, page, pageSize, cancellationToken);

        return Ok(response);
    }

    /// <summary>
    /// Returns a time-limited presigned URL for downloading an existing attachment's file content
    /// directly from storage - never the file bytes themselves, and never a redirect; the caller
    /// decides what to do with the URL. Requires access to the patient's historia clínica; see
    /// <see cref="IPatientAttachmentService"/>.
    /// </summary>
    [HttpGet("{attachmentId:guid}/download-url")]
    [ProducesResponseType(typeof(AttachmentDownloadUrlResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AttachmentDownloadUrlResponse>> GetDownloadUrl(
        Guid patientId,
        Guid attachmentId,
        CancellationToken cancellationToken)
    {
        var actingUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var actingUserRole = Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);

        var response = await patientAttachmentService.GetDownloadUrlAsync(patientId, attachmentId, actingUserId, actingUserRole, cancellationToken);

        return Ok(response);
    }
}
