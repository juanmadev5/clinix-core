namespace ClinixCore.Domain.PatientAttachments;

/// <summary>
/// Verifies that an uploaded attachment's actual file bytes match its declared content type, via
/// each format's own fixed magic-number/file-signature header - a client-declared content type is
/// never trusted on its own. Pure byte comparison, no framework dependency: the caller is
/// responsible for reading at least <see cref="MaxSignatureLengthBytes"/> bytes (or the whole
/// file, if shorter) from the start of the uploaded content before calling <see cref="Matches"/>.
/// The three content types checked here must stay in sync with
/// <c>ClinixCore.Application.PatientAttachments.UploadPatientAttachmentRequestValidator</c>'s own
/// content-type allow-list.
/// </summary>
public static class AttachmentContentSignatureValidator
{
    /// <summary>
    /// The longest signature this validator checks against (PNG's 8-byte header) - the minimum
    /// number of header bytes a caller needs to read for every known content type to be checked
    /// correctly.
    /// </summary>
    public const int MaxSignatureLengthBytes = 8;

    private static readonly byte[] PdfSignature = [0x25, 0x50, 0x44, 0x46];
    private static readonly byte[] PngSignature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    private static readonly byte[] JpegSignature = [0xFF, 0xD8, 0xFF];

    /// <summary>
    /// True when <paramref name="header"/> starts with the fixed signature bytes expected for
    /// <paramref name="contentType"/>. An unrecognized <paramref name="contentType"/> never
    /// matches - this method only vouches for the content types it actually knows a signature for.
    /// </summary>
    public static bool Matches(string contentType, ReadOnlySpan<byte> header)
    {
        if (string.Equals(contentType, "application/pdf", StringComparison.OrdinalIgnoreCase))
        {
            return StartsWith(header, PdfSignature);
        }

        if (string.Equals(contentType, "image/png", StringComparison.OrdinalIgnoreCase))
        {
            return StartsWith(header, PngSignature);
        }

        if (string.Equals(contentType, "image/jpeg", StringComparison.OrdinalIgnoreCase))
        {
            return StartsWith(header, JpegSignature);
        }

        return false;
    }

    private static bool StartsWith(ReadOnlySpan<byte> header, byte[] signature) =>
        header.Length >= signature.Length && header[..signature.Length].SequenceEqual(signature);
}
