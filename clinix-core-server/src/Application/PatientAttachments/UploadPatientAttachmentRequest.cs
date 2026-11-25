namespace ClinixCore.Application.PatientAttachments;

/// <summary>
/// The upload's own metadata, as reported by the client's multipart form part - deliberately a
/// plain record rather than carrying an ASP.NET Core <c>IFormFile</c> into this layer; the actual
/// file content is passed to <see cref="IPatientAttachmentService.UploadAttachmentAsync"/>
/// separately as a plain <see cref="Stream"/>, keeping Application free of any ASP.NET Core type.
/// </summary>
public sealed record UploadPatientAttachmentRequest(string FileName, string ContentType, long FileSizeBytes);
