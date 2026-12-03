using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Patients;

namespace ClinixCore.Application.Patients;

public sealed class PatientLookupService(IPatientRepository patientRepository, IAuditLogger auditLogger) : IPatientLookupService
{
    public async Task<PatientLookupResponse> LookUpByDocumentIdAsync(
        string documentId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        var normalizedDocumentId = PatientDocumentIdNormalizer.Normalize(documentId);

        var patient = await patientRepository.FindByNormalizedDocumentIdAsync(normalizedDocumentId, cancellationToken);
        if (patient is null)
        {
            // Misses are audited too, so a burst of guesses stands out in the audit trail - but
            // with no target at all, since there's no patient to point at and the attempted
            // document id itself must never be recorded.
            auditLogger.LogAction(new AuditEvent(AuditActions.PatientLookupMissedByAdmin, actingUserId, actingUserRole, TargetId: null, TargetType: null));
            throw new PatientNotFoundException();
        }

        auditLogger.LogAction(new AuditEvent(AuditActions.PatientLookedUpByAdmin, actingUserId, actingUserRole, patient.Id, AuditTargetTypes.Patient));

        return new PatientLookupResponse(patient.Id, patient.FullName);
    }
}
