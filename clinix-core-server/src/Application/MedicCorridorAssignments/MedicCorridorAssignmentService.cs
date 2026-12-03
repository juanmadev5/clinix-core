using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.MedicCorridorAssignments;

public sealed class MedicCorridorAssignmentService(
    IMedicCorridorAssignmentRepository medicCorridorAssignmentRepository,
    ICorridorRepository corridorRepository,
    IUserRepository userRepository,
    IAuditLogger auditLogger) : IMedicCorridorAssignmentService
{
    public async Task<MedicCorridorAssignmentResponse> AssignMedicAsync(
        Guid corridorId, CreateMedicCorridorAssignmentRequest request, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        var corridor = await corridorRepository.FindByIdAsync(corridorId, cancellationToken);
        if (corridor is null)
        {
            throw new CorridorNotFoundException();
        }

        var medic = await userRepository.FindByIdAsync(request.MedicId, cancellationToken);
        if (medic is null || medic.Role != Role.Medic)
        {
            throw new MedicNotFoundException();
        }

        if (medic.ConsultingRoomNumber is null)
        {
            throw new MedicNotEligibleForCorridorAssignmentException();
        }

        var assignment = new MedicCorridorAssignment(Guid.NewGuid(), medic.Id, corridorId, actingUserId, DateTimeOffset.UtcNow);
        await medicCorridorAssignmentRepository.AssignAsync(assignment, cancellationToken);

        auditLogger.LogAction(new AuditEvent(
            AuditActions.MedicCorridorAssignmentCreated, actingUserId, actingUserRole, medic.Id, AuditTargetTypes.MedicCorridorAssignment));

        return ToResponse(assignment, medic);
    }

    public async Task<PagedResponse<MedicCorridorAssignmentResponse>> ListAssignmentsAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var assignments = await medicCorridorAssignmentRepository.ListByCorridorAsync(corridorId, safePage, safePageSize, cancellationToken);
        var totalCount = await medicCorridorAssignmentRepository.CountByCorridorAsync(corridorId, cancellationToken);

        var medicIds = assignments.Select(assignment => assignment.MedicId).ToList();
        var medics = await userRepository.FindByIdsAsync(medicIds, cancellationToken);
        var medicsById = medics.ToDictionary(medic => medic.Id);

        var items = assignments.Select(assignment => ToResponse(assignment, medicsById[assignment.MedicId])).ToList();

        return new PagedResponse<MedicCorridorAssignmentResponse>(items, safePage, safePageSize, totalCount);
    }

    public async Task<PagedResponse<CorridorEligibleMedicResponse>> ListEligibleMedicsAsync(int page, int pageSize, CancellationToken cancellationToken)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var eligibleMedicsFilter = new UserListFilter(Role.Medic, IsActive: true, CreatedBy: null, HasConsultingRoomNumber: true);
        var medics = await userRepository.ListAsync(eligibleMedicsFilter, safePage, safePageSize, cancellationToken);
        var totalCount = await userRepository.CountAsync(eligibleMedicsFilter, cancellationToken);

        var medicIds = medics.Select(medic => medic.Id).ToList();
        var corridorIdsByMedicId = (await medicCorridorAssignmentRepository.FindByMedicsAsync(medicIds, cancellationToken))
            .ToDictionary(assignment => assignment.MedicId, assignment => assignment.CorridorId);

        var items = medics.Select(medic => ToEligibleMedicResponse(medic, corridorIdsByMedicId)).ToList();

        return new PagedResponse<CorridorEligibleMedicResponse>(items, safePage, safePageSize, totalCount);
    }

    // ConsultingRoomNumber is guaranteed non-null: ListEligibleMedicsAsync's HasConsultingRoomNumber
    // filter already excluded every médico without one at the query level.
    private static CorridorEligibleMedicResponse ToEligibleMedicResponse(User medic, IReadOnlyDictionary<Guid, Guid> corridorIdsByMedicId)
    {
        Guid? currentCorridorId = null;
        if (corridorIdsByMedicId.TryGetValue(medic.Id, out var assignedCorridorId))
        {
            currentCorridorId = assignedCorridorId;
        }

        return new CorridorEligibleMedicResponse(medic.Id, medic.FirstName, medic.LastName, medic.ConsultingRoomNumber!.Value, currentCorridorId);
    }

    private static MedicCorridorAssignmentResponse ToResponse(MedicCorridorAssignment assignment, User medic) =>
        new(assignment.Id, assignment.CorridorId, medic.Id, medic.FirstName, medic.LastName, assignment.AssignedAt);
}
