using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.ConsultationNotes;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.Patients;

namespace ClinixCore.Application.ConsultationNotes;

public sealed class ConsultationNoteService(
    IConsultationNoteRepository consultationNoteRepository,
    IPatientRepository patientRepository,
    IAppointmentRepository appointmentRepository,
    IPatientAccessGuard patientAccessGuard,
    IAuditLogger auditLogger) : IConsultationNoteService
{
    public async Task<ConsultationNoteResponse> CreateNoteAsync(
        Guid patientId,
        CreateConsultationNoteRequest request,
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

        var newNote = new ConsultationNote(
            Guid.NewGuid(),
            patient.Id,
            request.AppointmentId,
            actingUserId,
            request.Content.Trim(),
            DateTimeOffset.UtcNow);

        await consultationNoteRepository.AddAsync(newNote, cancellationToken);

        // Content is deliberately never attached to the audit event - it is free-text clinical
        // data, exactly the kind of value that must never reach a log line.
        auditLogger.LogAction(new AuditEvent(AuditActions.ConsultationNoteCreated, actingUserId, actingUserRole, newNote.Id, AuditTargetTypes.ConsultationNote));

        return ToResponse(newNote);
    }

    public async Task<PagedResponse<ConsultationNoteResponse>> ListNotesAsync(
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

        var notes = await consultationNoteRepository.ListByPatientAsync(patient.Id, safePage, safePageSize, cancellationToken);
        var totalCount = await consultationNoteRepository.CountByPatientAsync(patient.Id, cancellationToken);

        var items = notes.Select(ToResponse).ToList();

        return new PagedResponse<ConsultationNoteResponse>(items, safePage, safePageSize, totalCount);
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
            throw new InvalidConsultationNoteAppointmentException();
        }
    }

    private static ConsultationNoteResponse ToResponse(ConsultationNote note) =>
        new(note.Id, note.PatientId, note.AppointmentId, note.AuthorId, note.Content, note.CreatedAt);
}
