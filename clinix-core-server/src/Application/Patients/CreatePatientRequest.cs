namespace ClinixCore.Application.Patients;

public sealed record CreatePatientRequest(string FullName, string DocumentId, DateOnly? DateOfBirth, string? Phone);
