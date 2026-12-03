namespace ClinixCore.Domain.Patients;

/// <summary>
/// Criteria for listing patients. <see cref="SearchTerm"/>, when present, is already trimmed and
/// non-empty, and matches a patient whose full name or document id contains it, case-insensitively.
/// </summary>
public sealed record PatientListFilter(string? SearchTerm);
