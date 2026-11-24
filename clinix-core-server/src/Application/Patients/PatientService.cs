using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Patients;

namespace ClinixCore.Application.Patients;

public sealed class PatientService(IPatientRepository patientRepository, IAuditLogger auditLogger) : IPatientService
{
    public async Task<PatientResponse> RegisterPatientAsync(
        CreatePatientRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        var trimmedFullName = request.FullName.Trim();
        var trimmedDocumentId = request.DocumentId.Trim();
        var normalizedPhone = NormalizePhone(request.Phone);

        var normalizedDocumentId = PatientDocumentIdNormalizer.Normalize(trimmedDocumentId);
        var alreadyRegistered = await patientRepository.ExistsByNormalizedDocumentIdAsync(normalizedDocumentId, cancellationToken);
        if (alreadyRegistered)
        {
            throw new PatientDocumentIdAlreadyRegisteredException();
        }

        // request.DateOfBirth is guaranteed non-null here - CreatePatientRequestValidator already
        // rejected a null value before the controller ever calls this method.
        var newPatient = new Patient(
            Guid.NewGuid(),
            trimmedFullName,
            trimmedDocumentId,
            request.DateOfBirth!.Value,
            normalizedPhone,
            actingUserId,
            DateTimeOffset.UtcNow);

        await patientRepository.AddAsync(newPatient, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.PatientCreated, actingUserId, actingUserRole, newPatient.Id, AuditTargetTypes.Patient));

        return ToResponse(newPatient);
    }

    public async Task<PagedResponse<PatientResponse>> ListPatientsAsync(int page, int pageSize, CancellationToken cancellationToken)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var patients = await patientRepository.ListAsync(safePage, safePageSize, cancellationToken);
        var totalCount = await patientRepository.CountAsync(cancellationToken);

        var items = patients.Select(ToResponse).ToList();

        return new PagedResponse<PatientResponse>(items, safePage, safePageSize, totalCount);
    }

    private static string? NormalizePhone(string? phone) => string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();

    private static PatientResponse ToResponse(Patient patient) =>
        new(patient.Id, patient.FullName, patient.DocumentId, patient.DateOfBirth, patient.Phone);
}
