namespace ClinixCore.Domain.TechnicalErrors;

/// <summary>
/// A single unhandled exception the Api project's global exception handler ever catches, captured
/// for the sys_admin observability panel's "errores técnicos del sistema" view. Only ever written
/// from GlobalExceptionHandler's last-resort path - every other, specific domain exception has its
/// own IExceptionHandler mapping it to an expected 4xx response, so by the time something reaches
/// here it's a genuine, unanticipated technical failure rather than a predictable business error.
/// </summary>
public sealed record TechnicalError(
    Guid Id,
    DateTimeOffset OccurredAt,
    string ExceptionType,
    string Message,
    string RequestPath,
    string RequestMethod,
    string? CorrelationId);
