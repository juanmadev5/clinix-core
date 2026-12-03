namespace ClinixCore.Application.Patients;

/// <summary>
/// The minimal confirmation an admin gets back from an exact document-id lookup - just enough to
/// confirm it's the right person before granting access, deliberately nothing else (no date of
/// birth, phone, or the document id itself).
/// </summary>
public sealed record PatientLookupResponse(Guid PatientId, string FullName);
