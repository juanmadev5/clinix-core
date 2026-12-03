using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Queue;

/// <summary>
/// Builds each given médico's own current waiting-room state for today - who they're attending
/// (if anyone) and their remaining waiting queue in strict turno order, with patient names
/// resolved. Shared by every queue read (a whole corridor's, or one médico's own) so the queue's
/// shape and ordering rules live in exactly one place. See <see cref="MedicQueueSnapshotBuilder"/>.
/// </summary>
public interface IMedicQueueSnapshotBuilder
{
    /// <summary>
    /// Returns one <see cref="MedicQueueResponse"/> per entry of <paramref name="medics"/>, in the
    /// same order.
    /// </summary>
    Task<IReadOnlyList<MedicQueueResponse>> BuildAsync(IReadOnlyList<User> medics, CancellationToken cancellationToken);
}
