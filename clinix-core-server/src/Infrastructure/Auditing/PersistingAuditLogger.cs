using ClinixCore.Domain.Auditing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace ClinixCore.Infrastructure.Auditing;

/// <summary>
/// <see cref="IAuditLogger"/> implementation fanning out to two independent sinks: the existing,
/// already-tested <see cref="SerilogAuditLogger"/> console sink, unchanged, plus a best-effort
/// Postgres write via <see cref="IAuditEventRepository"/> - a new sink added as a new class
/// (Open/Closed) rather than by growing SerilogAuditLogger's own responsibility. Registered as a
/// singleton, the same lifetime <see cref="IAuditLogger"/> always had, so it can't take a scoped
/// <see cref="IAuditEventRepository"/> directly - it resolves one from a fresh
/// <see cref="IServiceScopeFactory"/>-created scope per call instead. The Postgres write is never
/// awaited by <see cref="LogAction"/> itself: that method's signature is synchronous and every one
/// of this project's existing call sites relies on it never blocking on I/O, exactly as it never
/// did when the only sink was the in-process Serilog write.
/// </summary>
public sealed class PersistingAuditLogger(
    SerilogAuditLogger consoleAuditLogger,
    IServiceScopeFactory scopeFactory,
    TimeProvider timeProvider,
    ILogger<PersistingAuditLogger> logger) : IAuditLogger
{
    public void LogAction(AuditEvent auditEvent)
    {
        consoleAuditLogger.LogAction(auditEvent);

        _ = PersistAsync(auditEvent);
    }

    /// <summary>
    /// Runs detached from the caller - see this class's own remarks. Uses its own DI scope rather
    /// than any request-scoped one, since this can still be running after the request that
    /// triggered it has already completed and disposed its own scope; and <see cref="CancellationToken.None"/>
    /// rather than that request's own token, since the audit record must still be written even if
    /// the originating request was itself cancelled. A write failure here is only ever logged, never
    /// rethrown - it must never surface back to <see cref="LogAction"/>'s caller, whose own business
    /// action has already succeeded by the time this runs.
    /// </summary>
    private async Task PersistAsync(AuditEvent auditEvent)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            var auditEventRepository = scope.ServiceProvider.GetRequiredService<IAuditEventRepository>();

            var storedAuditEvent = new StoredAuditEvent(
                Guid.NewGuid(),
                timeProvider.GetUtcNow(),
                auditEvent.Action,
                auditEvent.ActorId,
                auditEvent.ActorRole,
                auditEvent.TargetId,
                auditEvent.TargetType);

            await auditEventRepository.AddAsync(storedAuditEvent, CancellationToken.None);
        }
        catch (Exception exception)
        {
            logger.LogWarning(exception, "Failed to persist audit event {Action} to Postgres", auditEvent.Action);
        }
    }
}
