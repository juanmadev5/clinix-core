using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Queue;

/// <summary>
/// The acting role itself is already narrowed to Medic by MedicQueueController's own [Authorize];
/// the self-only ownership rule - the same one calling the next patient in enforces - lives here.
/// </summary>
public sealed class MedicQueueService(
    IUserRepository userRepository,
    IMedicQueueSnapshotBuilder medicQueueSnapshotBuilder) : IMedicQueueService
{
    public async Task<MedicQueueResponse> GetOwnQueueAsync(Guid medicId, Guid actingUserId, CancellationToken cancellationToken)
    {
        if (actingUserId != medicId)
        {
            throw new QueueActionNotAllowedException();
        }

        var medic = await userRepository.FindByIdAsync(medicId, cancellationToken)
            ?? throw new MedicNotFoundException();

        var medicQueues = await medicQueueSnapshotBuilder.BuildAsync([medic], cancellationToken);

        return medicQueues.Single();
    }
}
