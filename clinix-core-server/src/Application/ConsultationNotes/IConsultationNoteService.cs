using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.ConsultationNotes;

/// <summary>
/// Diagnósticos y notas de consulta. Both reading and writing go through the same
/// <see cref="ClinixCore.Domain.PatientAccess.IPatientAccessGuard"/> check - the access rule
/// doesn't distinguish read from write, so neither does this service.
/// </summary>
public interface IConsultationNoteService
{
    /// <summary>
    /// Records a new consultation note for <paramref name="patientId"/>.
    /// </summary>
    Task<ConsultationNoteResponse> CreateNoteAsync(
        Guid patientId,
        CreateConsultationNoteRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of <paramref name="patientId"/>'s consultation notes, most recently
    /// created first.
    /// </summary>
    Task<PagedResponse<ConsultationNoteResponse>> ListNotesAsync(
        Guid patientId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
