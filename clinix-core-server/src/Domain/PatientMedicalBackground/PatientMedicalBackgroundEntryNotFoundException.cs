namespace ClinixCore.Domain.PatientMedicalBackground;

/// <summary>
/// Thrown when an entry id doesn't resolve to an existing entry, or resolves to one belonging to a
/// different patient than the one in the request path.
/// </summary>
public sealed class PatientMedicalBackgroundEntryNotFoundException() : Exception("The requested patient medical background entry does not exist.");
