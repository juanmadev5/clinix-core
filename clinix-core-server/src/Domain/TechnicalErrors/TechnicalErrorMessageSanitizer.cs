using System.Text.RegularExpressions;

namespace ClinixCore.Domain.TechnicalErrors;

/// <summary>
/// Redacts the credential-shaped substrings a rare, unanticipated infrastructure-level exception
/// message could embed - e.g. a Npgsql connection string's own "Password=..." segment, or an
/// Authorization header value echoed back by an HTTP client exception - before <see cref="TechnicalError.Message"/>
/// is ever persisted for the sys_admin-only observability panel. Not a general secret-scrubbing
/// library: only the specific connection-string key/value and bearer-token shapes this project's own
/// Npgsql/AWS SDK/HTTP client dependencies could realistically put into an exception message.
/// </summary>
public static partial class TechnicalErrorMessageSanitizer
{
    private const string RedactedValue = "***";

    public static string Sanitize(string message)
    {
        var withoutCredentialKeyValuePairs = CredentialKeyValuePairPattern()
            .Replace(message, match => $"{match.Groups["key"].Value}={RedactedValue}");

        return BearerTokenPattern().Replace(withoutCredentialKeyValuePairs, $"Bearer {RedactedValue}");
    }

    [GeneratedRegex(@"(?<key>password|pwd|secret|api[_-]?key|access[_-]?key|client[_-]?secret)\s*=\s*[^;]+", RegexOptions.IgnoreCase)]
    private static partial Regex CredentialKeyValuePairPattern();

    [GeneratedRegex(@"Bearer\s+\S+", RegexOptions.IgnoreCase)]
    private static partial Regex BearerTokenPattern();
}
