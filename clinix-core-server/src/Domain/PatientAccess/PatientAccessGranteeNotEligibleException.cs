namespace ClinixCore.Domain.PatientAccess;

/// <summary>
/// Thrown when a patient-access-grant request's grantee doesn't resolve to an existing medic or
/// special account - a nonexistent user id and an existing account of any other role are equally
/// ineligible, since neither can ever hold access to patient data.
/// </summary>
public sealed class PatientAccessGranteeNotEligibleException()
    : Exception("The grantee must be an existing medic or special account.");
