namespace ClinixCore.Application.Specialties;

/// <summary>
/// Shared shape for a specialty returned to a caller - used both for the specialty just created
/// and for each item of the paginated list.
/// </summary>
public sealed record SpecialtyResponse(Guid SpecialtyId, string Name);
