using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Prescriptions;

namespace ClinixCore.Application.Prescriptions;

public sealed class PrescriptionService(
    IPrescriptionRepository prescriptionRepository,
    IPatientRepository patientRepository,
    IAppointmentRepository appointmentRepository,
    IPatientAccessGuard patientAccessGuard,
    IAuditLogger auditLogger) : IPrescriptionService
{
    public async Task<PrescriptionResponse> CreatePrescriptionAsync(
        Guid patientId,
        CreatePrescriptionRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await EnsureHasAccessAsync(patientId, actingUserId, actingUserRole, cancellationToken);

        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        if (request.AppointmentId is { } appointmentId)
        {
            await EnsureAppointmentBelongsToPatientAsync(appointmentId, patient.Id, cancellationToken);
        }

        var newPrescription = new Prescription(
            Guid.NewGuid(),
            patient.Id,
            request.AppointmentId,
            actingUserId,
            request.Medication.Trim(),
            request.Dosage.Trim(),
            request.DurationDescription.Trim(),
            DateTimeOffset.UtcNow);

        await prescriptionRepository.AddAsync(newPrescription, cancellationToken);

        // Medication/Dosage/DurationDescription are deliberately never attached to the audit
        // event - they are clinical data, exactly the kind of value that must never reach a log
        // line, even though each field is short/structured rather than a free-text narrative.
        auditLogger.LogAction(new AuditEvent(AuditActions.PrescriptionCreated, actingUserId, actingUserRole, newPrescription.Id, AuditTargetTypes.Prescription));

        return ToResponse(newPrescription);
    }

    public async Task<PagedResponse<PrescriptionResponse>> ListPrescriptionsAsync(
        Guid patientId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        await EnsureHasAccessAsync(patientId, actingUserId, actingUserRole, cancellationToken);

        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var prescriptions = await prescriptionRepository.ListByPatientAsync(patient.Id, safePage, safePageSize, cancellationToken);
        var totalCount = await prescriptionRepository.CountByPatientAsync(patient.Id, cancellationToken);

        var items = prescriptions.Select(ToResponse).ToList();

        return new PagedResponse<PrescriptionResponse>(items, safePage, safePageSize, totalCount);
    }

    /// <summary>
    /// The access check always runs before resolving the patient, so a request about a patient id
    /// that doesn't actually exist still gets rejected on access grounds (403) when the acting
    /// user could never have had access regardless of who that id belongs to - the same precedent
    /// IMedicAccessGuard already settled for médico configuration. Only once access is confirmed
    /// does a nonexistent patient surface as 404.
    /// </summary>
    private async Task EnsureHasAccessAsync(Guid patientId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        var hasAccess = await patientAccessGuard.HasAccessAsync(actingUserId, actingUserRole, patientId, cancellationToken);
        if (!hasAccess)
        {
            throw new PatientAccessDeniedException();
        }
    }

    private async Task EnsureAppointmentBelongsToPatientAsync(Guid appointmentId, Guid patientId, CancellationToken cancellationToken)
    {
        var appointment = await appointmentRepository.FindByIdAsync(appointmentId, cancellationToken);
        if (appointment is null || appointment.PatientId != patientId)
        {
            throw new InvalidPrescriptionAppointmentException();
        }
    }

    private static PrescriptionResponse ToResponse(Prescription prescription) =>
        new(
            prescription.Id,
            prescription.PatientId,
            prescription.AppointmentId,
            prescription.AuthorId,
            prescription.Medication,
            prescription.Dosage,
            prescription.DurationDescription,
            prescription.CreatedAt);
}
