using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.PatientAttachments;
using ClinixCore.Domain.Patients;
using FluentValidation;
using FluentValidation.Results;

namespace ClinixCore.Application.PatientAttachments;

public sealed class PatientAttachmentService(
    IPatientAttachmentRepository patientAttachmentRepository,
    IPatientRepository patientRepository,
    IPatientAccessGuard patientAccessGuard,
    IAttachmentStorage attachmentStorage,
    IAuditLogger auditLogger) : IPatientAttachmentService
{
    public async Task<PatientAttachmentResponse> UploadAttachmentAsync(
        Guid patientId,
        UploadPatientAttachmentRequest request,
        Stream content,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await EnsureHasAccessAsync(patientId, actingUserId, actingUserRole, cancellationToken);

        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        var attachmentId = Guid.NewGuid();
        var sanitizedFileName = PatientAttachmentFileNameSanitizer.Sanitize(request.FileName);

        // Buffered once so the exact same bytes back both the signature check below and the
        // actual upload - a client-declared ContentType is never trusted against the uploaded
        // stream without first confirming the file's own bytes agree with it.
        using var bufferedContent = new MemoryStream();
        await content.CopyToAsync(bufferedContent, cancellationToken);
        await EnsureContentMatchesDeclaredContentTypeAsync(bufferedContent, request.ContentType, cancellationToken);

        // Uploaded only now that access is confirmed and the patient is known to exist - never
        // before, so a denied/invalid request never writes anything to storage.
        var storageKey = await attachmentStorage.UploadAsync(
            patient.Id,
            attachmentId,
            sanitizedFileName,
            bufferedContent,
            request.ContentType,
            cancellationToken);

        var newAttachment = new PatientAttachment(
            attachmentId,
            patient.Id,
            actingUserId,
            sanitizedFileName,
            request.ContentType,
            request.FileSizeBytes,
            storageKey,
            DateTimeOffset.UtcNow);

        await patientAttachmentRepository.AddAsync(newAttachment, cancellationToken);

        // FileName is deliberately never attached to the audit event, even though it's metadata
        // rather than the file's actual clinical content - a client-chosen file name can still
        // embed clinically sensitive information (e.g. a patient's own name or a diagnosis typed
        // into the file name by whoever uploaded it), so it gets the same treatment as every other
        // field this project never logs. AuditEvent's own fixed shape (Guid/Role/short string
        // identifiers only) already makes attaching it structurally impossible either way.
        auditLogger.LogAction(new AuditEvent(AuditActions.PatientAttachmentUploaded, actingUserId, actingUserRole, newAttachment.Id, AuditTargetTypes.PatientAttachment));

        return ToResponse(newAttachment);
    }

    public async Task<PagedResponse<PatientAttachmentResponse>> ListAttachmentsAsync(
        Guid patientId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        await EnsureHasAccessAsync(patientId, actingUserId, actingUserRole, cancellationToken);

        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var attachments = await patientAttachmentRepository.ListByPatientAsync(patient.Id, safePage, safePageSize, cancellationToken);
        var totalCount = await patientAttachmentRepository.CountByPatientAsync(patient.Id, cancellationToken);

        var items = attachments.Select(ToResponse).ToList();

        return new PagedResponse<PatientAttachmentResponse>(items, safePage, safePageSize, totalCount);
    }

    public async Task<AttachmentDownloadUrlResponse> GetDownloadUrlAsync(
        Guid patientId,
        Guid attachmentId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await EnsureHasAccessAsync(patientId, actingUserId, actingUserRole, cancellationToken);

        var attachment = await patientAttachmentRepository.FindByIdAsync(attachmentId, cancellationToken);
        if (attachment is null || attachment.PatientId != patientId)
        {
            throw new PatientAttachmentNotFoundException();
        }

        var downloadUrl = await attachmentStorage.GetDownloadUrlAsync(attachment.StorageKey, cancellationToken);

        return new AttachmentDownloadUrlResponse(downloadUrl, DateTimeOffset.UtcNow.AddMinutes(AttachmentStorageDefaults.DownloadUrlExpiryMinutes));
    }

    /// <summary>
    /// The access check always runs before resolving the patient, so a request about a patient id
    /// that doesn't actually exist still gets rejected on access grounds (403) when the acting
    /// user could never have had access regardless of who that id belongs to - the same precedent
    /// IMedicAccessGuard already settled for médico configuration. Only once access is confirmed
    /// does a nonexistent patient surface as 404.
    /// </summary>
    private async Task EnsureHasAccessAsync(Guid patientId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        var hasAccess = await patientAccessGuard.HasAccessAsync(actingUserId, actingUserRole, patientId, cancellationToken);
        if (!hasAccess)
        {
            throw new PatientAccessDeniedException();
        }
    }

    /// <summary>
    /// Rejects an upload whose actual bytes don't match its declared content type, via
    /// <see cref="AttachmentContentSignatureValidator"/>'s magic-number check - a mislabeled
    /// upload (e.g. arbitrary bytes declared as "application/pdf") is caught here, before
    /// anything reaches storage. <paramref name="bufferedContent"/>'s position is left at 0 either
    /// way, ready for the caller's own subsequent read.
    /// </summary>
    private static async Task EnsureContentMatchesDeclaredContentTypeAsync(MemoryStream bufferedContent, string declaredContentType, CancellationToken cancellationToken)
    {
        bufferedContent.Position = 0;

        var headerLength = (int)Math.Min(bufferedContent.Length, AttachmentContentSignatureValidator.MaxSignatureLengthBytes);
        var header = new byte[headerLength];
        await bufferedContent.ReadExactlyAsync(header, cancellationToken);

        bufferedContent.Position = 0;

        if (!AttachmentContentSignatureValidator.Matches(declaredContentType, header))
        {
            throw new ValidationException([
                new ValidationFailure(nameof(UploadPatientAttachmentRequest.ContentType), "'ContentType' does not match the uploaded file's actual content.")
            ]);
        }
    }

    private static PatientAttachmentResponse ToResponse(PatientAttachment attachment) =>
        new(
            attachment.Id,
            attachment.PatientId,
            attachment.AuthorId,
            attachment.FileName,
            attachment.ContentType,
            attachment.FileSizeBytes,
            attachment.CreatedAt);
}
