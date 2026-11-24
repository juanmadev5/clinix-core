using ClinixCore.Domain.Auditing;
using Microsoft.Extensions.Logging;

namespace ClinixCore.Infrastructure.Auditing;

/// <summary>
/// Emits one structured, Information-level log line per <see cref="AuditEvent"/> through this
/// project's existing Serilog pipeline (see Program.cs's <c>AddSerilog</c>), via the same
/// <see cref="ILogger{TCategoryName}"/> abstraction GlobalExceptionHandler already logs through,
/// rather than depending on Serilog's own <c>ILogger</c> type directly. These are normal business
/// events, not errors/warnings, so every call logs at <see cref="LogLevel.Information"/>.
/// </summary>
public sealed class SerilogAuditLogger(ILogger<SerilogAuditLogger> logger) : IAuditLogger
{
    public void LogAction(AuditEvent auditEvent) =>
        logger.LogInformation(
            "Audit: {Action} by {ActorId} ({ActorRole}) on {TargetType} {TargetId}",
            auditEvent.Action,
            auditEvent.ActorId,
            auditEvent.ActorRole,
            auditEvent.TargetType,
            auditEvent.TargetId);
}
