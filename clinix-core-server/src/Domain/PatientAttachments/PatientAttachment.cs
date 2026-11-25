namespace ClinixCore.Domain.PatientAttachments;

/// <summary>
/// Metadata for one adjunto de estudio médico (lab result, imaging file, etc.) recorded against a
/// patient's historia clínica - the actual file content lives in external object storage (AWS S3
/// in this project's Infrastructure implementation, behind <see cref="IAttachmentStorage"/>), never
/// in this database; this entity only tracks what was uploaded and where to find it. Append-only,
/// the same precedent <see cref="ClinixCore.Domain.ConsultationNotes.ConsultationNote"/> and
/// <see cref="ClinixCore.Domain.Prescriptions.Prescription"/> already settled - there is no
/// update/delete, a mistaken upload simply isn't referenced from anywhere a clinician would look.
/// <see cref="FileName"/> is the sanitized form of the name the uploader's client sent (see
/// <see cref="PatientAttachmentFileNameSanitizer"/>) - the raw, client-supplied name is never
/// trusted or stored as-is. <see cref="StorageKey"/> is the S3 object key this attachment's bytes
/// are stored under - an internal detail, never exposed to an API consumer directly.
/// </summary>
public sealed class PatientAttachment
{
    public PatientAttachment(
        Guid id,
        Guid patientId,
        Guid authorId,
        string fileName,
        string contentType,
        long fileSizeBytes,
        string storageKey,
        DateTimeOffset createdAt)
    {
        Id = id;
        PatientId = patientId;
        AuthorId = authorId;
        FileName = fileName;
        ContentType = contentType;
        FileSizeBytes = fileSizeBytes;
        StorageKey = storageKey;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public Guid PatientId { get; }

    public Guid AuthorId { get; }

    public string FileName { get; }

    public string ContentType { get; }

    public long FileSizeBytes { get; }

    public string StorageKey { get; }

    public DateTimeOffset CreatedAt { get; }
}
