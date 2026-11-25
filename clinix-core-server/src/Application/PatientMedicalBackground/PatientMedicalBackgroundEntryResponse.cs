using ClinixCore.Domain.PatientMedicalBackground;

namespace ClinixCore.Application.PatientMedicalBackground;

/// <summary>
/// Shared shape for an entry returned to a caller - used both for the entry just created/
/// deactivated and for each item of the paginated list.
/// </summary>
public sealed record PatientMedicalBackgroundEntryResponse(
    Guid EntryId,
    Guid PatientId,
    PatientMedicalBackgroundEntryType Type,
    string Description,
    Guid AuthorId,
    DateTimeOffset CreatedAt,
    bool IsActive);
