namespace ClinixCore.Domain.PatientAccess;

/// <summary>
/// An admin-granted, clinic-mode-only authorization for a medic/special account to access a
/// specific patient's historia clínica - see IPatientAccessGuard for how this combines with
/// independent mode's automatic access to gate that access. Revoking access deletes the row
/// outright; there is no separate revoked flag to track.
/// </summary>
public sealed class PatientAccessGrant
{
    public PatientAccessGrant(Guid id, Guid patientId, Guid granteeUserId, Guid grantedBy, DateTimeOffset grantedAt)
    {
        Id = id;
        PatientId = patientId;
        GranteeUserId = granteeUserId;
        GrantedBy = grantedBy;
        GrantedAt = grantedAt;
    }

    public Guid Id { get; }

    public Guid PatientId { get; }

    public Guid GranteeUserId { get; }

    public Guid GrantedBy { get; }

    public DateTimeOffset GrantedAt { get; }
}
