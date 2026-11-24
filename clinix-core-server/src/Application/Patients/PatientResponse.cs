namespace ClinixCore.Application.Patients;

/// <summary>
/// Shared shape for a patient returned to a caller - used both for the patient just registered and
/// for each item of the paginated list.
/// </summary>
public sealed record PatientResponse(Guid PatientId, string FullName, string DocumentId, DateOnly DateOfBirth, string? Phone);
