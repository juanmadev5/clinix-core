namespace ClinixCore.Infrastructure.PatientAttachments;

/// <summary>
/// Bound from the "AttachmentStorage" configuration section. Neither value is a secret - the
/// bucket name and region are not sensitive, unlike AWS credentials themselves, which this project
/// never configures explicitly (see <c>S3AttachmentStorage</c>'s own remarks).
/// </summary>
public sealed class AttachmentStorageOptions
{
    public const string SectionName = "AttachmentStorage";

    public required string BucketName { get; init; }

    public required string Region { get; init; }
}
