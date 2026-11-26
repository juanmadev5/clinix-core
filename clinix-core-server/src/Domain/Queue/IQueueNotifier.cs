namespace ClinixCore.Domain.Queue;

/// <summary>
/// Publishes a real-time waiting-room queue update to a corridor's screen(s). The implementation
/// (Infrastructure, backed by SignalR) must never let a publish failure surface to the caller -
/// the HTTP action's own state transition is already durably committed to Postgres by the time
/// this is called, and the live push is a best-effort enhancement on top of it, not the system of
/// record.
/// </summary>
public interface IQueueNotifier
{
    Task PublishAsync(Guid corridorId, QueueNotification notification, CancellationToken cancellationToken);
}
