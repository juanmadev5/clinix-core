namespace ClinixCore.Domain.PatientMedicalBackground;

/// <summary>
/// Thrown when deactivating an entry that's already deactivated.
/// </summary>
public sealed class PatientMedicalBackgroundEntryAlreadyDeactivatedException() : Exception("This patient medical background entry is already deactivated.");
