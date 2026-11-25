namespace ClinixCore.Domain.PatientAttachments;

/// <summary>
/// Port to the external object-storage backend a patient attachment's actual file bytes live in -
/// AWS S3, via this project's Infrastructure-layer <c>S3AttachmentStorage</c>. Domain/Application
/// never see a raw AWS SDK type, only this interface. <paramref name="fileName"/>-shaped
/// parameters are expected to already be sanitized by the caller (see
/// <see cref="PatientAttachmentFileNameSanitizer"/>) before reaching this port - it does not
/// sanitize them again.
/// </summary>
public interface IAttachmentStorage
{
    /// <summary>
    /// Uploads <paramref name="content"/> and returns the storage key it was persisted under. The
    /// exact key format built from <paramref name="patientId"/>/<paramref name="attachmentId"/>/
    /// <paramref name="fileName"/> is an implementation detail of the storage backend - callers
    /// only need the returned key to later fetch a download URL for it, never to reconstruct it
    /// themselves.
    /// </summary>
    Task<string> UploadAsync(
        Guid patientId,
        Guid attachmentId,
        string fileName,
        Stream content,
        string contentType,
        CancellationToken cancellationToken);

    /// <summary>
    /// Returns a time-limited presigned URL a client can use to download the object at
    /// <paramref name="storageKey"/> directly from the storage backend, valid for
    /// <see cref="AttachmentStorageDefaults.DownloadUrlExpiryMinutes"/> minutes from now.
    /// </summary>
    Task<Uri> GetDownloadUrlAsync(string storageKey, CancellationToken cancellationToken);
}
