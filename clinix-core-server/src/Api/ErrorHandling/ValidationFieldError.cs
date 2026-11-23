using System.Text.Json.Serialization;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// One field-level validation failure. Carries only the field name and message - never the
/// rejected value, to avoid logging or echoing back potentially sensitive user input.
/// </summary>
public sealed record ValidationFieldError(
    [property: JsonPropertyName("field")] string Field,
    [property: JsonPropertyName("message")] string Message);
