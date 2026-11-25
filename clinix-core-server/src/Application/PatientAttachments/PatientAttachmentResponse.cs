namespace ClinixCore.Application.PatientAttachments;

/// <summary>
/// Shared shape for an attachment's metadata returned to a caller - used both for the attachment
/// just uploaded and for each item of the paginated list. Deliberately never carries the
/// <c>StorageKey</c> - that's an internal detail; a caller who wants the file goes through
/// <see cref="IPatientAttachmentService.GetDownloadUrlAsync"/> instead.
/// </summary>
public sealed record PatientAttachmentResponse(
    Guid AttachmentId,
    Guid PatientId,
    Guid AuthorId,
    string FileName,
    string ContentType,
    long FileSizeBytes,
    DateTimeOffset CreatedAt);
