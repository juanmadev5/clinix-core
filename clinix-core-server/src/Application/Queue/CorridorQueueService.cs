using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Queue;

public sealed class CorridorQueueService(
    ICorridorRepository corridorRepository,
    IMedicCorridorAssignmentRepository medicCorridorAssignmentRepository,
    IUserRepository userRepository,
    IMedicQueueSnapshotBuilder medicQueueSnapshotBuilder) : ICorridorQueueService
{
    public async Task<CorridorQueueResponse> GetQueueAsync(Guid corridorId, CancellationToken cancellationToken)
    {
        _ = await corridorRepository.FindByIdAsync(corridorId, cancellationToken) ?? throw new CorridorNotFoundException();

        var assignments = await medicCorridorAssignmentRepository.ListAllByCorridorAsync(corridorId, cancellationToken);
        var medicIds = assignments.Select(assignment => assignment.MedicId).ToList();
        var medicsById = (await userRepository.FindByIdsAsync(medicIds, cancellationToken)).ToDictionary(medic => medic.Id);

        var assignedMedics = medicIds
            .Where(medicsById.ContainsKey)
            .Select(medicId => medicsById[medicId])
            .ToList();

        var medicQueues = await medicQueueSnapshotBuilder.BuildAsync(assignedMedics, cancellationToken);

        return new CorridorQueueResponse(corridorId, medicQueues);
    }
}
