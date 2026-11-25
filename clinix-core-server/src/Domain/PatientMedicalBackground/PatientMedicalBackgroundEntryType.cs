namespace ClinixCore.Domain.PatientMedicalBackground;

/// <summary>
/// The closed set of kinds a persistent patient medical-background fact can be - as opposed to
/// consultation notes/prescriptions, which are always tied to a point in time across consultations.
/// Persisted and transmitted by name, never by ordinal.
/// </summary>
public enum PatientMedicalBackgroundEntryType
{
    Allergy,
    History
}
