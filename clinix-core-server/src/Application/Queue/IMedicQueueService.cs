namespace ClinixCore.Application.Queue;

/// <summary>
/// Reads a médico's own current waiting-room state - the same per-médico shape a corridor's queue
/// read returns, but reachable whether or not the médico is assigned to a corridor or has a
/// consulting room number. Médico-only, and only their own; see <see cref="MedicQueueService"/>.
/// </summary>
public interface IMedicQueueService
{
    Task<MedicQueueResponse> GetOwnQueueAsync(Guid medicId, Guid actingUserId, CancellationToken cancellationToken);
}
