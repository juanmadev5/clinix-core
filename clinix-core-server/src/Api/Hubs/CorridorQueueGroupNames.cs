namespace ClinixCore.Api.Hubs;

/// <summary>
/// Builds the SignalR group name for a corridor's waiting-room screen(s) - shared by
/// <see cref="CorridorQueueHub"/> (joining) and <see cref="SignalRQueueNotifier"/> (publishing) so
/// the two never drift apart on the naming scheme.
/// </summary>
internal static class CorridorQueueGroupNames
{
    internal static string ForCorridor(Guid corridorId) => $"corridor-{corridorId}";
}
