namespace ClinixCore.Application.Queue;

/// <summary>
/// A corridor's current waiting-room state - every médico assigned to it, each with their own
/// consulting room number, who they're currently attending (if anyone), and their remaining
/// waiting queue in strict turno order. Read-only; the real-time push (see
/// ClinixCore.Domain.Queue.IQueueNotifier) is what keeps a connected client in sync afterward -
/// this is only the initial/catch-up snapshot.
/// </summary>
public sealed record CorridorQueueResponse(Guid CorridorId, IReadOnlyList<MedicQueueResponse> Medics);
