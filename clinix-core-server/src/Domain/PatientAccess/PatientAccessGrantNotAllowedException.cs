namespace ClinixCore.Domain.PatientAccess;

/// <summary>
/// Thrown when an admin attempts to grant or revoke patient access while in independent mode (no
/// admin account exists anywhere) - access there is automatic (see <see cref="IPatientAccessGuard"/>)
/// and is never grantable/revocable through this mechanism.
/// </summary>
public sealed class PatientAccessGrantNotAllowedException()
    : Exception("Patient access grants only apply in clinic mode; access is automatic in independent mode.");
