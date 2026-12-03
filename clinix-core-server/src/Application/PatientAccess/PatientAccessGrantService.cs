using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.PatientAccess;

/// <summary>
/// The acting role itself is already narrowed to Admin by PatientAccessGrantsController's own
/// [Authorize] - only the institution-mode and target-validity checks live here. Listing has no
/// finer-grained rule than the controller's own role check (nor a mode restriction - unlike
/// grant/revoke, a plain read has no automatic-access case it could ever conflict with), so it
/// isn't re-checked here.
/// </summary>
public sealed class PatientAccessGrantService(
    IPatientAccessGrantRepository patientAccessGrantRepository,
    IPatientRepository patientRepository,
    IUserRepository userRepository,
    IInstitutionModeProvider institutionModeProvider,
    IAuditLogger auditLogger) : IPatientAccessGrantService
{
    // AddAsync silently no-ops when a concurrent insert for the same (patient, grantee) pair wins
    // the race, so the winning row is re-read afterward rather than assumed to be this call's own.
    // One retry covers the one additional case that re-read can't resolve by itself: the winning
    // row getting revoked in the gap between the swallowed exception and the re-read - the slot is
    // free again by then, so a second insert attempt should succeed cleanly.
    private const int MaxGrantPersistAttempts = 2;

    public async Task<PatientAccessGrantResponse> GrantAccessAsync(
        Guid patientId,
        GrantPatientAccessRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await EnsureClinicModeAsync(cancellationToken);

        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        var grantee = await userRepository.FindByIdAsync(request.GranteeUserId, cancellationToken);
        if (grantee is null || (grantee.Role != Role.Medic && grantee.Role != Role.Special))
        {
            throw new PatientAccessGranteeNotEligibleException();
        }

        var existingGrant = await patientAccessGrantRepository.FindAsync(patient.Id, grantee.Id, cancellationToken);
        if (existingGrant is not null)
        {
            return ToResponse(existingGrant, grantee);
        }

        var persistedGrant = await PersistGrantAsync(patient.Id, grantee.Id, actingUserId, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.PatientAccessGranted, actingUserId, actingUserRole, patient.Id, AuditTargetTypes.PatientAccessGrant));

        return ToResponse(persistedGrant, grantee);
    }

    private async Task<PatientAccessGrant> PersistGrantAsync(Guid patientId, Guid granteeId, Guid actingUserId, CancellationToken cancellationToken)
    {
        for (var attempt = 1; attempt <= MaxGrantPersistAttempts; attempt++)
        {
            var candidateGrant = new PatientAccessGrant(Guid.NewGuid(), patientId, granteeId, actingUserId, DateTimeOffset.UtcNow);
            await patientAccessGrantRepository.AddAsync(candidateGrant, cancellationToken);

            var persistedGrant = await patientAccessGrantRepository.FindAsync(patientId, granteeId, cancellationToken);
            if (persistedGrant is not null)
            {
                return persistedGrant;
            }
        }

        throw new PatientAccessGrantConcurrencyException();
    }

    public async Task RevokeAccessAsync(Guid patientId, Guid granteeUserId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        await EnsureClinicModeAsync(cancellationToken);

        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        var wasRevoked = await patientAccessGrantRepository.RemoveAsync(patient.Id, granteeUserId, cancellationToken);
        if (wasRevoked)
        {
            auditLogger.LogAction(new AuditEvent(AuditActions.PatientAccessRevoked, actingUserId, actingUserRole, patient.Id, AuditTargetTypes.PatientAccessGrant));
        }
    }

    public async Task<PagedResponse<PatientAccessGrantResponse>> ListGrantsAsync(
        Guid patientId,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var grants = await patientAccessGrantRepository.ListByPatientAsync(patient.Id, safePage, safePageSize, cancellationToken);
        var totalCount = await patientAccessGrantRepository.CountByPatientAsync(patient.Id, cancellationToken);

        if (grants.Count == 0)
        {
            return new PagedResponse<PatientAccessGrantResponse>([], safePage, safePageSize, totalCount);
        }

        var granteeIds = grants.Select(grant => grant.GranteeUserId).Distinct().ToList();
        var granteesById = (await userRepository.FindByIdsAsync(granteeIds, cancellationToken)).ToDictionary(grantee => grantee.Id);

        // grantee_user_id is a foreign key to users and accounts are never hard-deleted, so every
        // grant's grantee is guaranteed to resolve.
        var items = grants.Select(grant => ToResponse(grant, granteesById[grant.GranteeUserId])).ToList();

        return new PagedResponse<PatientAccessGrantResponse>(items, safePage, safePageSize, totalCount);
    }

    private async Task EnsureClinicModeAsync(CancellationToken cancellationToken)
    {
        var isClinicMode = await institutionModeProvider.IsClinicModeAsync(cancellationToken);
        if (!isClinicMode)
        {
            throw new PatientAccessGrantNotAllowedException();
        }
    }

    private static PatientAccessGrantResponse ToResponse(PatientAccessGrant grant, User grantee) =>
        new(grant.PatientId, grant.GranteeUserId, grantee.FirstName, grantee.LastName, grantee.Role, grant.GrantedBy, grant.GrantedAt);
}
