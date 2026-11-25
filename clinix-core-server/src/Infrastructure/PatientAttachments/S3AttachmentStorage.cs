using Amazon;
using Amazon.S3;
using Amazon.S3.Model;
using ClinixCore.Domain.PatientAttachments;
using Microsoft.Extensions.Options;

namespace ClinixCore.Infrastructure.PatientAttachments;

/// <summary>
/// AWS S3-backed implementation of <see cref="IAttachmentStorage"/>. Credentials come from the AWS
/// SDK for .NET's own default credential provider chain (environment variables, shared credentials
/// file, or an attached IAM role) - this project never configures an access key/secret explicitly,
/// anywhere. Only the bucket name and region are this project's own configuration. The
/// <see cref="IAmazonS3"/> client is expensive to construct and safe to reuse across requests, so
/// one is built once here and this class is registered as a singleton.
/// </summary>
public sealed class S3AttachmentStorage : IAttachmentStorage, IDisposable
{
    private readonly IAmazonS3 _s3Client;
    private readonly string _bucketName;

    public S3AttachmentStorage(IOptions<AttachmentStorageOptions> options)
    {
        _bucketName = options.Value.BucketName;
        _s3Client = new AmazonS3Client(RegionEndpoint.GetBySystemName(options.Value.Region));
    }

    public async Task<string> UploadAsync(
        Guid patientId,
        Guid attachmentId,
        string fileName,
        Stream content,
        string contentType,
        CancellationToken cancellationToken)
    {
        var storageKey = BuildStorageKey(patientId, attachmentId, fileName);

        await _s3Client.PutObjectAsync(
            new PutObjectRequest
            {
                BucketName = _bucketName,
                Key = storageKey,
                InputStream = content,
                ContentType = contentType,
                // The caller owns content's lifetime (it's the request's own upload stream) -
                // never let the SDK close it, overriding its own default of true.
                AutoCloseStream = false
            },
            cancellationToken);

        return storageKey;
    }

    public async Task<Uri> GetDownloadUrlAsync(string storageKey, CancellationToken cancellationToken)
    {
        var presignedUrl = await _s3Client.GetPreSignedURLAsync(new GetPreSignedUrlRequest
        {
            BucketName = _bucketName,
            Key = storageKey,
            Verb = HttpVerb.GET,
            Expires = DateTime.UtcNow.AddMinutes(AttachmentStorageDefaults.DownloadUrlExpiryMinutes)
        });

        return new Uri(presignedUrl);
    }

    private static string BuildStorageKey(Guid patientId, Guid attachmentId, string fileName) =>
        $"patients/{patientId}/{attachmentId}/{fileName}";

    // This class is registered as a singleton, so the ASP.NET Core DI container disposes it
    // (and, transitively, the IAmazonS3 client it owns) automatically on host shutdown - no extra
    // registration is needed for that beyond implementing IDisposable.
    public void Dispose() => _s3Client.Dispose();
}
