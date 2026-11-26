namespace ClinixCore.Application.TechnicalErrors;

/// <summary>
/// Wire shape of a single persisted technical error, returned by GET
/// /api/v1/sys-admin/technical-errors.
/// </summary>
public sealed record TechnicalErrorResponse(
    Guid Id,
    string ExceptionType,
    string Message,
    string RequestPath,
    string RequestMethod,
    string? CorrelationId,
    DateTimeOffset OccurredAt);
