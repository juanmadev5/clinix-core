using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.PatientAttachments;

/// <summary>
/// Adjuntos de estudios médicos (análisis de laboratorio, imágenes, etc.) - the last slice of
/// `docs/PROJECT.md` §3 (historia clínica). Every action - upload, list, fetch a download URL -
/// goes through the same <see cref="ClinixCore.Domain.PatientAccess.IPatientAccessGuard"/> check as
/// every other clinical-data feature; the access rule doesn't distinguish read from write, so
/// neither does this service.
/// </summary>
public interface IPatientAttachmentService
{
    /// <summary>
    /// Uploads <paramref name="content"/> to storage and records its metadata against
    /// <paramref name="patientId"/>'s historia clínica. The upload only happens once access is
    /// confirmed, the patient is known to exist, and the file's own bytes have been checked
    /// against its declared content type - never before.
    /// </summary>
    Task<PatientAttachmentResponse> UploadAttachmentAsync(
        Guid patientId,
        UploadPatientAttachmentRequest request,
        Stream content,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of <paramref name="patientId"/>'s attachments, most recently created first.
    /// </summary>
    Task<PagedResponse<PatientAttachmentResponse>> ListAttachmentsAsync(
        Guid patientId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken);

    /// <summary>
    /// Returns a time-limited presigned URL for downloading an existing attachment's file content
    /// directly from storage.
    /// </summary>
    Task<AttachmentDownloadUrlResponse> GetDownloadUrlAsync(
        Guid patientId,
        Guid attachmentId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);
}
