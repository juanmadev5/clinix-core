using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.PatientMedicalBackground;
using ClinixCore.Domain.Patients;

namespace ClinixCore.Application.PatientMedicalBackground;

public sealed class PatientMedicalBackgroundService(
    IPatientMedicalBackgroundRepository patientMedicalBackgroundRepository,
    IPatientRepository patientRepository,
    IPatientAccessGuard patientAccessGuard,
    IAuditLogger auditLogger) : IPatientMedicalBackgroundService
{
    public async Task<PatientMedicalBackgroundEntryResponse> CreateEntryAsync(
        Guid patientId,
        CreatePatientMedicalBackgroundEntryRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await EnsureHasAccessAsync(patientId, actingUserId, actingUserRole, cancellationToken);

        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        var newEntry = new PatientMedicalBackgroundEntry(
            Guid.NewGuid(),
            patient.Id,
            request.Type,
            request.Description.Trim(),
            actingUserId,
            DateTimeOffset.UtcNow);

        await patientMedicalBackgroundRepository.AddAsync(newEntry, cancellationToken);

        // Description is deliberately never attached to the audit event - it is clinical data,
        // exactly the kind of value that must never reach a log line.
        auditLogger.LogAction(new AuditEvent(AuditActions.PatientMedicalBackgroundEntryAdded, actingUserId, actingUserRole, newEntry.Id, AuditTargetTypes.PatientMedicalBackgroundEntry));

        return ToResponse(newEntry);
    }

    public async Task<PagedResponse<PatientMedicalBackgroundEntryResponse>> ListEntriesAsync(
        Guid patientId,
        Guid actingUserId,
        Role actingUserRole,
        bool includeInactive,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        await EnsureHasAccessAsync(patientId, actingUserId, actingUserRole, cancellationToken);

        var patient = await patientRepository.FindByIdAsync(patientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var entries = await patientMedicalBackgroundRepository.ListByPatientAsync(patient.Id, includeInactive, safePage, safePageSize, cancellationToken);
        var totalCount = await patientMedicalBackgroundRepository.CountByPatientAsync(patient.Id, includeInactive, cancellationToken);

        var items = entries.Select(ToResponse).ToList();

        return new PagedResponse<PatientMedicalBackgroundEntryResponse>(items, safePage, safePageSize, totalCount);
    }

    public async Task<PatientMedicalBackgroundEntryResponse> DeactivateEntryAsync(
        Guid patientId,
        Guid entryId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await EnsureHasAccessAsync(patientId, actingUserId, actingUserRole, cancellationToken);

        var entry = await patientMedicalBackgroundRepository.FindByIdAsync(entryId, cancellationToken);
        if (entry is null || entry.PatientId != patientId)
        {
            throw new PatientMedicalBackgroundEntryNotFoundException();
        }

        if (!entry.IsActive)
        {
            throw new PatientMedicalBackgroundEntryAlreadyDeactivatedException();
        }

        entry.Deactivate();
        await patientMedicalBackgroundRepository.UpdateAsync(entry, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.PatientMedicalBackgroundEntryDeactivated, actingUserId, actingUserRole, entry.Id, AuditTargetTypes.PatientMedicalBackgroundEntry));

        return ToResponse(entry);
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

    private static PatientMedicalBackgroundEntryResponse ToResponse(PatientMedicalBackgroundEntry entry) =>
        new(
            entry.Id,
            entry.PatientId,
            entry.Type,
            entry.Description,
            entry.AuthorId,
            entry.CreatedAt,
            entry.IsActive);
}
