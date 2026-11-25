using FluentValidation;

namespace ClinixCore.Application.PatientAttachments;

public sealed class UploadPatientAttachmentRequestValidator : AbstractValidator<UploadPatientAttachmentRequest>
{
    public const int MaximumFileNameLength = 255;

    // 10 MB: comfortably covers a scanned lab report or a camera/phone photo of a study, the
    // spec's own examples, while still bounding memory/storage cost per upload and staying well
    // under Kestrel's default 30 MB request body limit, so no server-level limit needs raising for
    // this feature.
    public const long MaximumFileSizeBytes = 10 * 1024 * 1024;

    // Closed, explicit allow-list matching the spec's own examples (análisis de laboratorio,
    // imágenes) - anything else is rejected rather than guessed at.
    public static readonly IReadOnlyCollection<string> AllowedContentTypes = ["image/jpeg", "image/png", "application/pdf"];

    public UploadPatientAttachmentRequestValidator()
    {
        // NotEmpty already rejects a null/empty/whitespace-only string, covering "non-empty after
        // trim" without a separate Must clause for that part.
        RuleFor(request => request.FileName)
            .NotEmpty()
            .Must(fileName => fileName.Trim().Length <= MaximumFileNameLength)
            .WithMessage($"'FileName' must be {MaximumFileNameLength} characters or fewer.");

        RuleFor(request => request.ContentType)
            .Must(contentType => AllowedContentTypes.Contains(contentType, StringComparer.OrdinalIgnoreCase))
            .WithMessage($"'ContentType' must be one of: {string.Join(", ", AllowedContentTypes)}.");

        RuleFor(request => request.FileSizeBytes)
            .GreaterThan(0)
            .LessThanOrEqualTo(MaximumFileSizeBytes)
            .WithMessage($"'FileSizeBytes' must be greater than 0 and at most {MaximumFileSizeBytes} bytes.");
    }
}
