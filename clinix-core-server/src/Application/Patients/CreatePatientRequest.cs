namespace ClinixCore.Application.Patients;

public sealed record CreatePatientRequest(string FullName, DateOnly? DateOfBirth, string? Phone);
