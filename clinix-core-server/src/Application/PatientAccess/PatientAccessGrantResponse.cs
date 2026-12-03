using ClinixCore.Domain;

namespace ClinixCore.Application.PatientAccess;

/// <summary>
/// A patient-access grant as returned to admin. The grantee's name and role are resolved alongside
/// <see cref="GranteeUserId"/> so the grant list can show who holds access without a second lookup
/// per row - admin can already list every account, so this exposes nothing new.
/// </summary>
public sealed record PatientAccessGrantResponse(
    Guid PatientId,
    Guid GranteeUserId,
    string GranteeFirstName,
    string GranteeLastName,
    Role GranteeRole,
    Guid GrantedBy,
    DateTimeOffset GrantedAt);
