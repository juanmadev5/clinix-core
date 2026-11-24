using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.PatientAccess;

namespace ClinixCore.Application.PatientAccess;

/// <summary>
/// Admin-only management of explicit patient-access grants - who among the institution's
/// medic/special accounts may access a given patient's historia clínica. Applicable only in
/// clinic mode; see <see cref="IPatientAccessGuard"/> for how a grant actually gates access.
/// <c>actingUserRole</c> parameters below are only carried for audit purposes, not for any
/// permission decision this service makes itself - the controller's own <c>[Authorize(Roles =
/// nameof(Role.Admin))]</c> is already the only acting-role rule that applies here.
/// </summary>
public interface IPatientAccessGrantService
{
    /// <summary>
    /// Grants a medic/special account access to a patient's historia clínica. Idempotent: granting
    /// access that's already granted is a no-op that returns the existing grant as-is - including
    /// its original <see cref="PatientAccessGrantResponse.GrantedBy"/>/<see
    /// cref="PatientAccessGrantResponse.GrantedAt"/> - rather than an error or a refreshed grant.
    /// </summary>
    Task<PatientAccessGrantResponse> GrantAccessAsync(
        Guid patientId,
        GrantPatientAccessRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    /// <summary>
    /// Revokes a medic/special account's access to a patient's historia clínica. Idempotent:
    /// revoking access that isn't currently granted is a no-op, not an error.
    /// </summary>
    Task RevokeAccessAsync(Guid patientId, Guid granteeUserId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);

    /// <summary>
    /// Lists a patient's current access grants, paginated.
    /// </summary>
    Task<PagedResponse<PatientAccessGrantResponse>> ListGrantsAsync(Guid patientId, int page, int pageSize, CancellationToken cancellationToken);
}
