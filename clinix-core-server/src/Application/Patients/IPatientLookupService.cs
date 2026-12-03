using ClinixCore.Domain;

namespace ClinixCore.Application.Patients;

/// <summary>
/// Admin-only, exact-match patient lookup by document id - the one way admin can resolve a
/// patient id to grant médicos/specials access to that patient's historia clínica, without ever
/// being able to list or browse the patient registry. Which role may call this is enforced
/// entirely by PatientLookupController's own <c>[Authorize]</c>; <c>actingUserRole</c> is only
/// carried for audit purposes.
/// </summary>
public interface IPatientLookupService
{
    /// <summary>
    /// Finds the patient whose document id matches <paramref name="documentId"/> case-insensitively
    /// (the same comparison document-id deduplication uses), throwing
    /// ClinixCore.Domain.Patients.PatientNotFoundException if none does. Every call is audited
    /// either way - a hit with the patient as target, a miss with no target at all - and never
    /// with the document id itself.
    /// </summary>
    Task<PatientLookupResponse> LookUpByDocumentIdAsync(
        string documentId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);
}
