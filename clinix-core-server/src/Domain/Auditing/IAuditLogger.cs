namespace ClinixCore.Domain.Auditing;

/// <summary>
/// Port for recording a business-action audit event (see <see cref="AuditEvent"/>) - backs
/// docs/PROJECT.md's sys_admin observability panel. Synchronous, not <see cref="Task"/>-returning:
/// the real implementation's underlying mechanism (Serilog, see
/// ClinixCore.Infrastructure.Auditing.SerilogAuditLogger) is itself a synchronous, in-process,
/// fire-and-forget call with no I/O to await, so an async signature here would be pure ceremony
/// with no real benefit.
/// </summary>
public interface IAuditLogger
{
    void LogAction(AuditEvent auditEvent);
}
