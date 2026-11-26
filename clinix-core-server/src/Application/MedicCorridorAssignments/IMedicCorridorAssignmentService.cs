using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.MedicCorridorAssignments;

/// <summary>
/// Assigns a médico (who already has a consulting room number assigned by admin) to a corridor -
/// `display`-only, enforced at the controller level; the médico's own eligibility is the one
/// finer-grained rule enforced here. See <see cref="MedicCorridorAssignmentService"/>.
/// </summary>
public interface IMedicCorridorAssignmentService
{
    Task<MedicCorridorAssignmentResponse> AssignMedicAsync(
        Guid corridorId, CreateMedicCorridorAssignmentRequest request, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);

    Task<PagedResponse<MedicCorridorAssignmentResponse>> ListAssignmentsAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken);
}
