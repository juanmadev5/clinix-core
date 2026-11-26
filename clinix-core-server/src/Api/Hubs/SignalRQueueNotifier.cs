using ClinixCore.Domain.Queue;
using Microsoft.AspNetCore.SignalR;

namespace ClinixCore.Api.Hubs;

/// <summary>
/// <see cref="IQueueNotifier"/> backed by SignalR, broadcasting to the corridor's own group (see
/// <see cref="CorridorQueueGroupNames"/>). Deliberately swallows any broadcast failure (e.g. a
/// transient Redis backplane blip) instead of propagating it - by the time this runs, the
/// appointment's state transition is already durably committed to Postgres, and the live push is
/// a best-effort enhancement on top of it, never the system of record; see
/// <see cref="IQueueNotifier"/>'s own remarks.
/// </summary>
public sealed class SignalRQueueNotifier(IHubContext<CorridorQueueHub> hubContext, ILogger<SignalRQueueNotifier> logger) : IQueueNotifier
{
    private const string ReceiveQueueUpdateMethod = "ReceiveQueueUpdate";

    public async Task PublishAsync(Guid corridorId, QueueNotification notification, CancellationToken cancellationToken)
    {
        try
        {
            await hubContext.Clients
                .Group(CorridorQueueGroupNames.ForCorridor(corridorId))
                .SendAsync(ReceiveQueueUpdateMethod, notification, cancellationToken);
        }
        catch (Exception exception)
        {
            logger.LogWarning(exception, "Failed to publish a queue notification for corridor {CorridorId}", corridorId);
        }
    }
}
