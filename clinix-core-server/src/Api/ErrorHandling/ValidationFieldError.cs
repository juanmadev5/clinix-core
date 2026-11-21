using System.Text.Json.Serialization;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// One field-level validation failure. Carries only the field name and message - never the
/// rejected value - per docs/conventions/backend/error-handling.md.
/// </summary>
public sealed record ValidationFieldError(
    [property: JsonPropertyName("field")] string Field,
    [property: JsonPropertyName("message")] string Message);
