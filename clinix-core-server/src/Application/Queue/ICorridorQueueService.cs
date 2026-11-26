namespace ClinixCore.Application.Queue;

/// <summary>
/// Reads a corridor's current waiting-room state - the plain-REST catch-up/initial-load
/// counterpart to the real-time push a connected client receives afterward. See
/// <see cref="CorridorQueueService"/>.
/// </summary>
public interface ICorridorQueueService
{
    Task<CorridorQueueResponse> GetQueueAsync(Guid corridorId, CancellationToken cancellationToken);
}
