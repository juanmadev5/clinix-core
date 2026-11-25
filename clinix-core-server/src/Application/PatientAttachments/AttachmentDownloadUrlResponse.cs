namespace ClinixCore.Application.PatientAttachments;

/// <summary>
/// A time-limited presigned download URL plus its own expiry, so the caller knows exactly how
/// long it stays valid without needing to assume or hardcode the window on the client side.
/// </summary>
public sealed record AttachmentDownloadUrlResponse(Uri DownloadUrl, DateTimeOffset ExpiresAt);
