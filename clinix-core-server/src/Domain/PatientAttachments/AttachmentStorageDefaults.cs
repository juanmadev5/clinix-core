namespace ClinixCore.Domain.PatientAttachments;

/// <summary>
/// Shared, single-sourced presigned-download-URL expiry - used by both the Infrastructure-layer
/// <c>S3AttachmentStorage</c> (to set the actual presigned URL's expiration) and the
/// Application-layer <c>PatientAttachmentService</c> (to report that same expiry back to the
/// caller), so the two can never drift apart. Kept short since a patient attachment is sensitive
/// medical content and a presigned URL is valid for anyone who has it, not just the original
/// caller - 15 minutes is comfortably enough to start a download after requesting the URL, without
/// leaving a long-lived, unauthenticated way to fetch the file if the URL ever leaks (browser
/// history, a proxy log, a forwarded link).
/// </summary>
public static class AttachmentStorageDefaults
{
    public const int DownloadUrlExpiryMinutes = 15;
}
