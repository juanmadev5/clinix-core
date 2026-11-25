namespace ClinixCore.Domain.PatientAttachments;

/// <summary>
/// Sanitizes a client-supplied attachment file name before it is ever used to build an S3 storage
/// key or stored as this attachment's own <see cref="PatientAttachment.FileName"/> - the raw,
/// client-controlled name is never trusted for either purpose, since it could carry path-traversal
/// segments ("../") or characters that aren't safe in a storage key. Strips any directory portion,
/// replaces every character outside a small safe set with "_", and falls back to a fixed
/// placeholder name if nothing safe is left once that's done.
/// </summary>
public static class PatientAttachmentFileNameSanitizer
{
    private const string FallbackFileName = "attachment";

    public static string Sanitize(string fileName)
    {
        var nameOnly = Path.GetFileName(fileName.Trim());

        var sanitizedCharacters = nameOnly
            .Select(character => char.IsLetterOrDigit(character) || character is '.' or '-' or '_' ? character : '_')
            .ToArray();
        var sanitized = new string(sanitizedCharacters).Trim('.', '_');

        return sanitized.Length == 0 ? FallbackFileName : sanitized;
    }
}
